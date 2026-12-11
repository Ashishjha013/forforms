import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

const SCRYPT_N = 2 ** 17;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_SALT_LENGTH = 16;
const SCRYPT_MAX_MEMORY = 256 * 1024 * 1024;
const SCRYPT_PREFIX = `scrypt$v1$N=${SCRYPT_N},r=${SCRYPT_R},p=${SCRYPT_P}$`;
export const MAX_SCRYPT_CONCURRENCY = 2;
export const MAX_PENDING_SCRYPT_OPERATIONS = 8;

export class ScryptCapacityError extends Error {
  constructor() {
    super("Password hashing capacity is full");
    this.name = "ScryptCapacityError";
  }
}

export function createScryptLimiter(
  maxConcurrent: number,
  maxPending = MAX_PENDING_SCRYPT_OPERATIONS,
) {
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1)
    throw new RangeError("maxConcurrent must be a positive integer");
  if (!Number.isInteger(maxPending) || maxPending < 0)
    throw new RangeError("maxPending must be a non-negative integer");

  let active = 0;
  const waiting: Array<() => void> = [];

  return {
    async run<T>(operation: () => Promise<T>): Promise<T> {
      if (active >= maxConcurrent) {
        if (waiting.length >= maxPending) throw new ScryptCapacityError();
        await new Promise<void>((resolve) => waiting.push(resolve));
      } else {
        active += 1;
      }

      try {
        return await operation();
      } finally {
        const next = waiting.shift();
        // Keep the slot counted as active while the queued operation resumes.
        if (next) next();
        else active -= 1;
      }
    },
  };
}

const scryptLimiter = createScryptLimiter(MAX_SCRYPT_CONCURRENCY);

async function deriveScryptKey(password: string, salt: Buffer) {
  return scryptLimiter.run(
    () =>
      new Promise<Buffer>((resolve, reject) => {
        scryptCallback(
          password,
          salt,
          SCRYPT_KEY_LENGTH,
          { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: SCRYPT_MAX_MEMORY },
          (error, key) => (error ? reject(error) : resolve(key)),
        );
      }),
  );
}

export async function createScryptPasswordHash(password: string) {
  const salt = randomBytes(SCRYPT_SALT_LENGTH);
  const key = await deriveScryptKey(password, salt);
  return `${SCRYPT_PREFIX}${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyScryptPasswordHash(password: string, storedHash: string) {
  const parts = storedHash.split("$");
  if (parts.length !== 5 || `${parts[0]}$${parts[1]}$${parts[2]}$` !== SCRYPT_PREFIX) return false;

  const saltPart = parts[3];
  const keyPart = parts[4];
  if (saltPart === undefined || keyPart === undefined) return false;

  const salt = Buffer.from(saltPart, "base64url");
  const expected = Buffer.from(keyPart, "base64url");
  if (
    salt.length !== SCRYPT_SALT_LENGTH ||
    salt.toString("base64url") !== saltPart ||
    expected.length !== SCRYPT_KEY_LENGTH ||
    expected.toString("base64url") !== keyPart
  )
    return false;

  const actual = await deriveScryptKey(password, salt);
  return timingSafeEqual(actual, expected);
}
