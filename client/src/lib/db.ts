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

/**
 * Connect the shared client, or reconnect it after a failed attempt. It returns at
 * once when the client is already connected.
 *
 * Call it before Better Auth reads the database. When the driver's automatic
 * connection fails (e.g. a timeout on a cold serverless start), the driver closes that
 * connection and every later query fails with "Topology is closed". Only an explicit
 * connect() opens a new one.
 */
export const connectMongo = () => mongoClient.connect();
