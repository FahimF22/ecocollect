/**
 * Create (or repair) the initial admin account.
 *
 *   npm run seed:admin
 *
 * Reads ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD from .env.local. Public sign-up
 * can only create customers, so this script is the only way to create the first
 * admin. Running it again is safe: an existing account is promoted to admin and
 * reactivated, and its password is left unchanged.
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const name = process.env.ADMIN_NAME?.trim() || "EcoCollect Admin";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const phone = process.env.ADMIN_PHONE?.trim() || "01700000000";

  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local first.");
  }

  // Imported after the env is loaded, because these modules validate it on import.
  const { auth } = await import("../src/lib/auth");
  const { db, mongoClient } = await import("../src/lib/db");
  const users = db.collection("user");

  try {
    let user = await users.findOne({ email });

    if (!user) {
      await auth.api.signUpEmail({ body: { name, email, password, phone } });
      user = await users.findOne({ email });
      console.log(`Created admin account ${email}`);
    } else {
      console.log(`Account ${email} already exists, making sure it is an active admin`);
    }

    await users.updateOne(
      { _id: user!._id },
      { $set: { role: "admin", isActive: true, emailVerified: true, updatedAt: new Date() } },
    );
    console.log("Done. You can now sign in at /login");
  } finally {
    // Better Auth creates its indexes in the background; let that finish first.
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await mongoClient.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
