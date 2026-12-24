import bcrypt from "bcryptjs";

/**
 * Passwords are hashed with bcrypt (cost 12). The Express API uses the same
 * algorithm when an admin creates an operator account, so both apps can
 * create and verify the same credentials.
 */
const SALT_ROUNDS = 12;

export const hashPassword = (password: string) => bcrypt.hash(password, SALT_ROUNDS);

export const verifyPassword = ({ hash, password }: { hash: string; password: string }) =>
  bcrypt.compare(password, hash);
