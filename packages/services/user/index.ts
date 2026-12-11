import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import * as JWT from "jsonwebtoken";
import { and, db, eq, gt, lte } from "@repo/database";
import { usersTable } from "@repo/database/models/user";
import { revokedSessionsTable } from "@repo/database/models/revoked-session";
import {
  type CreateUserWithEmailAndPasswordInputType,
  GenerateUserTokenPayloadType,
  SignInUserWithEmailAndPasswordInputType,
  createUserWithEmailAndPasswordInput,
  generateUserTokenPayload,
  signInUserWithEmailAndPasswordInput,
} from "./model";
import { env } from "../env";
import {
  createScryptPasswordHash,
  ScryptCapacityError,
  verifyScryptPasswordHash,
} from "./password-hashing";

export { ScryptCapacityError } from "./password-hashing";

export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

class UserService {
  private async getUserByEmail(email: string) {
    const result = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (!result || result.length === 0) return null;
    return result[0];
  }

  private async generateUserToken(payload: GenerateUserTokenPayloadType) {
    const { id } = await generateUserTokenPayload.parseAsync(payload);
    await this.removeExpiredRevocations();
    const token = JWT.sign({ id }, env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: SESSION_TTL_SECONDS,
      jwtid: randomUUID(),
    });
    return { token };
  }

  private verifySignedUserToken(
    token: string,
  ): (GenerateUserTokenPayloadType & { exp: number }) | null {
    try {
      const result = JWT.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
      if (typeof result === "string" || typeof result.exp !== "number") return null;
      const parsed = generateUserTokenPayload.safeParse(result);
      return parsed.success ? { ...parsed.data, exp: result.exp } : null;
    } catch (error) {
      if (error instanceof JWT.JsonWebTokenError) return null;
      throw error;
    }
  }

  private getTokenHash(token: string) {
    return createHash("sha256").update(token, "utf8").digest("hex");
  }

  private async removeExpiredRevocations() {
    await db.delete(revokedSessionsTable).where(lte(revokedSessionsTable.expiresAt, new Date()));
  }

  private async verifyUserToken(token: string): Promise<GenerateUserTokenPayloadType | null> {
    const session = this.verifySignedUserToken(token);
    if (!session) return null;

    const revoked = await db
      .select({ tokenHash: revokedSessionsTable.tokenHash })
      .from(revokedSessionsTable)
      .where(
        and(
          eq(revokedSessionsTable.tokenHash, this.getTokenHash(token)),
          gt(revokedSessionsTable.expiresAt, new Date()),
        ),
      )
      .limit(1);

    return revoked.length === 0 ? { id: session.id } : null;
  }

  public async getUserInfoById(id: string) {
    const user = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        fullName: usersTable.fullName,
        profileImageUrl: usersTable.profileImageUrl,
      })
      .from(usersTable)
      .where(eq(usersTable.id, id));

    return user[0] ?? null;
  }

  private generateLegacyHash(salt: string, password: string) {
    return createHmac("sha256", salt).update(password).digest("hex");
  }

  private verifyLegacyPassword(salt: string, storedHash: string, password: string) {
    if (!/^[a-f0-9]{64}$/.test(storedHash)) return false;
    const actual = Buffer.from(this.generateLegacyHash(salt, password), "hex");
    const expected = Buffer.from(storedHash, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  public async createUserWithEmailAndPassword(payload: CreateUserWithEmailAndPasswordInputType) {
    const { fullName, email, password } =
      await createUserWithEmailAndPasswordInput.parseAsync(payload);

    const hash = await createScryptPasswordHash(password);

    // Create user in DB
    const userInsertResult = await db
      .insert(usersTable)
      .values({ email, fullName, password: hash, salt: null })
      .onConflictDoNothing({ target: usersTable.email })
      .returning({
        id: usersTable.id,
      });

    if (!userInsertResult[0]) return null;

    const userId = userInsertResult[0].id;
    const { token } = await this.generateUserToken({ id: userId });

    return {
      id: userId,
      token,
    };
  }

  public async signInUserWithEmailAndPassword(payload: SignInUserWithEmailAndPasswordInputType) {
    const { email, password } = await signInUserWithEmailAndPasswordInput.parseAsync(payload);

    const existingUser = await this.getUserByEmail(email);
    if (!existingUser?.password) return null;

    const legacySalt = existingUser.salt;
    const validPassword = legacySalt
      ? this.verifyLegacyPassword(legacySalt, existingUser.password, password)
      : await verifyScryptPasswordHash(password, existingUser.password);
    if (!validPassword) return null;

    if (legacySalt) {
      const upgradedHash = await createScryptPasswordHash(password);
      await db
        .update(usersTable)
        .set({ password: upgradedHash, salt: null })
        .where(
          and(
            eq(usersTable.id, existingUser.id),
            eq(usersTable.password, existingUser.password),
            eq(usersTable.salt, legacySalt),
          ),
        );
    }

    const { token } = await this.generateUserToken({ id: existingUser.id });

    return {
      id: existingUser.id,
      token,
    };
  }

  public async verifyAndDecodeUserToken(token: string) {
    return this.verifyUserToken(token);
  }

  public async revokeUserToken(token: string | undefined) {
    if (!token) return;

    const session = this.verifySignedUserToken(token);
    if (!session) return;

    await this.removeExpiredRevocations();
    await db
      .insert(revokedSessionsTable)
      .values({
        tokenHash: this.getTokenHash(token),
        expiresAt: new Date(session.exp * 1000),
      })
      .onConflictDoNothing({ target: revokedSessionsTable.tokenHash });
  }
}

export default UserService;
