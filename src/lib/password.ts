import bcrypt from "bcryptjs";

/** bcrypt work factor. 13 means each guess costs 8192 rounds of key stretching, so cracking a stolen hash is very slow. */
export const BCRYPT_COST = 13;
export const hashPassword = (pw: string) => bcrypt.hash(pw, BCRYPT_COST);
/** Hashes made at an older, cheaper cost are upgraded the next time that person signs in. */
export const needsRehash = (hash: string) => bcrypt.getRounds(hash) < BCRYPT_COST;
