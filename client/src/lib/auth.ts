import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { db, mongoClient } from "./db";
import { env } from "./env";
import { hashPassword, verifyPassword } from "./password";
import { emailSchema, nameSchema, passwordSchema, phoneSchema } from "./validations/auth";

/** What public sign-up must contain. Role is never accepted from the client. */
const signUpBodySchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
});

const isAccountActive = async (userId: string) => {
  const user = await db
    .collection("user")
    .findOne({ _id: new ObjectId(userId) }, { projection: { isActive: 1 } });
  return user?.isActive !== false;
};

export const auth = betterAuth({
  appName: "EcoCollect",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client: mongoClient }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 64,
    autoSignIn: true,
    password: { hash: hashPassword, verify: verifyPassword },
  },

  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    },
  },

  user: {
    additionalFields: {
      // input: false → cannot be set through sign-up or update-user. Only the
      // admin seed script and the Express API (admin routes) change these.
      role: { type: "string", required: false, defaultValue: "customer", input: false },
      isActive: { type: "boolean", required: false, defaultValue: true, input: false },
      phone: { type: "string", required: false, input: true, validator: { input: phoneSchema } },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh once a day
  },

  databaseHooks: {
    session: {
      create: {
        // Deactivated accounts cannot sign in (email/password or Google).
        before: async (session) => {
          if (!(await isAccountActive(session.userId))) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been deactivated. Please contact support.",
            });
          }
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const result = signUpBodySchema.safeParse(ctx.body);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", {
            message: result.error.issues[0]?.message ?? "Invalid registration details",
          });
        }
      }

      // New passwords follow the same rules as sign-up.
      if (ctx.path === "/change-password") {
        const result = passwordSchema.safeParse(ctx.body?.newPassword);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", {
            message: result.error.issues[0]?.message ?? "Invalid new password",
          });
        }
      }

      // Profile changes go through the Express API (PATCH /api/users/me), which
      // validates every field; Better Auth's own update route is not used.
      if (ctx.path === "/update-user") {
        throw new APIError("FORBIDDEN", { message: "Update your details from your profile page" });
      }
    }),
  },

  plugins: [
    // Short-lived JWTs for the Express API, verified there with /api/auth/jwks.
    jwt({
      jwt: {
        issuer: env.BETTER_AUTH_URL,
        audience: env.BETTER_AUTH_URL,
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          email: user.email,
          name: user.name,
          role: user.role ?? "customer",
        }),
      },
    }),
    nextCookies(), // must stay last
  ],
});

export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];
