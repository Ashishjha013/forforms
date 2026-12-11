import type { CookieOptions, Request, Response } from "express";
import { SESSION_TTL_SECONDS } from "@repo/services/user";
import type { TRPCContext } from "../context";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "strict",
  secure: ["production", "prod"].some((mode) => mode === process.env.NODE_ENV),
};
const name = "authentication-token";

export const createCookieFactory = (res: Response) => (key: string, value: string) =>
  res.cookie(key, value, { ...cookieOptions, maxAge: SESSION_TTL_SECONDS * 1000 });
export const getCookieFactory =
  (req: Request) =>
  (key: string): string | undefined =>
    req.cookies?.[key];
export const clearCookieFactory = (res: Response) => (key: string) =>
  res.clearCookie(key, cookieOptions);

export const setAuthenticationCookie = (ctx: TRPCContext, token: string) =>
  ctx.createCookie(name, token);
export const getAuthenticationCookie = (ctx: TRPCContext) => ctx.getCookie(name);
export const clearAuthenticationCookie = (ctx: TRPCContext) => ctx.clearCookie(name);
