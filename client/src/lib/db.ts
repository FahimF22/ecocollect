import { MongoClient } from "mongodb";
import { env } from "./env";

/**
 * One MongoClient per server instance. In development the client is kept on
 * `globalThis` so hot reloads don't open a new connection pool each time.
 */
const globalForMongo = globalThis as unknown as { mongoClient?: MongoClient };

export const mongoClient = globalForMongo.mongoClient ?? new MongoClient(env.MONGODB_URI);

if (process.env.NODE_ENV !== "production") globalForMongo.mongoClient = mongoClient;

/** The database named in MONGODB_URI (`ecocollect`). */
export const db = mongoClient.db();
