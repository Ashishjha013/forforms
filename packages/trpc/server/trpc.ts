import { initTRPC, TRPCError } from "@trpc/server";
import { OpenApiMeta } from "trpc-to-openapi";

import { createContext } from "./context";
import { clearAuthenticationCookie, getAuthenticationCookie } from "./utils/cookie";
import { userService } from "./services";

export const tRPCContext = initTRPC.meta<OpenApiMeta>().context<typeof createContext>().create({});

export const router = tRPCContext.router;

export const publicProcedure = tRPCContext.procedure;

export const authenticatedProcedure = tRPCContext.procedure.use(async (options) => {
  const { ctx } = options;

  const userToken = getAuthenticationCookie(ctx);
  if (!userToken) throw new TRPCError({ code: "UNAUTHORIZED" });
  const session = await userService.verifyAndDecodeUserToken(userToken);
  const user = session && (await userService.getUserInfoById(session.id));
  if (!user) {
    clearAuthenticationCookie(ctx);
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return options.next({
    ctx: {
      ...ctx,
      user,
    },
  });
});
