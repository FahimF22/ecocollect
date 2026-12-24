import bcrypt from 'bcryptjs';
import mongoose, { type Types } from 'mongoose';

/**
 * Direct access to the collections Better Auth owns (`account`, `session`).
 * The Express API only touches them to manage operator logins, and keeps the
 * exact document shape Better Auth writes.
 */
const SALT_ROUNDS = 12; // same cost as the Next.js app

const accounts = () => mongoose.connection.collection('account');
const sessions = () => mongoose.connection.collection('session');

export const hashPassword = (plain: string) => bcrypt.hash(plain, SALT_ROUNDS);

/** Create (or replace) the email/password login for a user. */
export async function setCredentialPassword(userId: Types.ObjectId, plain: string) {
  const now = new Date();
  await accounts().updateOne(
    { userId, providerId: 'credential' },
    {
      $set: { password: await hashPassword(plain), updatedAt: now },
      $setOnInsert: { accountId: String(userId), providerId: 'credential', userId, createdAt: now },
    },
    { upsert: true },
  );
}

/** Sign a user out everywhere by deleting their Better Auth sessions. */
export async function revokeSessions(userId: Types.ObjectId) {
  const result = await sessions().deleteMany({ userId });
  return result.deletedCount;
}

/** Remove every login (accounts and sessions) of a deleted user. */
export async function deleteAuthRecords(userId: Types.ObjectId) {
  await Promise.all([accounts().deleteMany({ userId }), sessions().deleteMany({ userId })]);
}
