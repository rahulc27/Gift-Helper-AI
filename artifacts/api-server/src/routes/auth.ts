import crypto from "crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { z } from "zod";
import { GetCurrentAuthUserResponse } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  clearSession,
  createSession,
  getSessionId,
  SESSION_COOKIE,
  SESSION_TTL,
  IS_PRODUCTION,
  type SessionData,
} from "../lib/auth";

const router: IRouter = Router();

const AuthCredentialsBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
});

function setSessionCookie(res: Response, sid: string) {
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function derivePasswordHash(password: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(derivedKey.toString("hex"));
    });
  });
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = await derivePasswordHash(password, salt);
  return `${salt}:${digest}`;
}

async function verifyPassword(
  password: string,
  storedPasswordHash: string | null,
): Promise<boolean> {
  if (!storedPasswordHash) return false;

  const [salt, expectedHash] = storedPasswordHash.split(":");
  if (!salt || !expectedHash) return false;

  const digest = await derivePasswordHash(password, salt);
  const expected = Buffer.from(expectedHash, "hex");
  const actual = Buffer.from(digest, "hex");

  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function toAuthUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    profileImageUrl: user.profileImageUrl,
  };
}

async function createUserSession(res: Response, user: typeof usersTable.$inferSelect) {
  const sessionData: SessionData = {
    user: toAuthUser(user),
  };

  const sid = await createSession(sessionData);
  setSessionCookie(res, sid);
}

router.get("/auth/user", (req: Request, res: Response) => {
  res.json(
    GetCurrentAuthUserResponse.parse({
      user: req.isAuthenticated() ? req.user : null,
    }),
  );
});

router.post("/auth/register", async (req: Request, res: Response) => {
  const parsed = AuthCredentialsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid registration details" });
    return;
  }

  const email = normalizeEmail(parsed.data.email);
  const [existingUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existingUser?.passwordHash) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const [user] = existingUser
    ? await db
        .update(usersTable)
        .set({
          email,
          passwordHash,
          firstName: parsed.data.firstName ?? existingUser.firstName,
          lastName: parsed.data.lastName ?? existingUser.lastName,
          updatedAt: new Date(),
        })
        .where(eq(usersTable.id, existingUser.id))
        .returning()
    : await db
        .insert(usersTable)
        .values({
          email,
          passwordHash,
          firstName: parsed.data.firstName ?? null,
          lastName: parsed.data.lastName ?? null,
          profileImageUrl: null,
        })
        .returning();

  await createUserSession(res, user);
  res.status(201).json({ user: toAuthUser(user) });
});

router.post("/auth/login", async (req: Request, res: Response) => {
  const parsed = AuthCredentialsBody.pick({
    email: true,
    password: true,
  }).safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: "Invalid login details" });
    return;
  }

  const email = normalizeEmail(parsed.data.email);
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    res.status(401).json({ error: "Incorrect email or password" });
    return;
  }

  await createUserSession(res, user);
  res.json({ user: toAuthUser(user) });
});

router.post("/auth/logout", async (req: Request, res: Response) => {
  const sid = getSessionId(req);
  await clearSession(res, sid);
  res.json({ success: true });
});

router.get("/logout", async (req: Request, res: Response) => {
  const sid = getSessionId(req);
  await clearSession(res, sid);
  res.redirect("/");
});

export default router;
