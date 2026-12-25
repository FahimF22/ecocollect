import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { connectMongo } from "@/lib/db";

const handlers = toNextJsHandler(auth);

/** Connect (or reconnect) the database before Better Auth handles the request. */
const withDatabase =
  (handler: (request: Request) => Promise<Response>) => async (request: Request) => {
    try {
      await connectMongo();
    } catch (error) {
      console.error("Could not connect to MongoDB", error);
      return Response.json(
        { message: "The service is temporarily unavailable. Please try again." },
        { status: 503 },
      );
    }
    return handler(request);
  };

export const GET = withDatabase(handlers.GET);
export const POST = withDatabase(handlers.POST);
