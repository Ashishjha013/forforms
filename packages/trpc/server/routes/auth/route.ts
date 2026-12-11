import { TRPCError } from "@trpc/server";
import { ScryptCapacityError } from "@repo/services/user";
import { z } from "zod";
import { userService } from "../../services";
import { authenticatedProcedure, publicProcedure, router } from "../../trpc";
import {
  clearAuthenticationCookie,
  getAuthenticationCookie,
  setAuthenticationCookie,
} from "../../utils/cookie";
import { generatePath } from "../../utils/path-generator";
import {
  createUserWithEmailAndPasswordInputModel,
  createUserWithEmailAndPasswordOutputModel,
  getLoggedInUserInfoInputModel,
  getLoggedInUserInfoOutputModel,
  signInUserWithEmailAndPasswordInputModel,
  signInUserWithEmailAndPasswordOutputModel,
} from "./model";

const TAGS = ["Authentication"];
const getPath = generatePath("/authentication");

async function runWithPasswordHashCapacity<T>(operation: () => Promise<T>) {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ScryptCapacityError)
      throw new TRPCError({
        code: "SERVICE_UNAVAILABLE",
        message: "Authentication is temporarily unavailable. Please retry shortly.",
      });
    throw error;
  }
}

export const authRouter = router({
  createUserWithEmailAndPassword: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/createUserWithEmailAndPassword"),
        tags: TAGS,
      },
    })
    .input(createUserWithEmailAndPasswordInputModel)
    .output(createUserWithEmailAndPasswordOutputModel)
    .mutation(async ({ input, ctx }) => {
      const { fullName, email, password } = input;

      const result = await runWithPasswordHashCapacity(() =>
        userService.createUserWithEmailAndPassword({ fullName, email, password }),
      );

      if (!result)
        throw new TRPCError({
          code: "CONFLICT",
          message: "An account could not be created with that email.",
        });
      setAuthenticationCookie(ctx, result.token);
      return { id: result.id };
    }),

  signInUserWithEmailAndPassword: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/signInUserWithEmailAndPassword"),
        tags: TAGS,
      },
    })
    .input(signInUserWithEmailAndPasswordInputModel)
    .output(signInUserWithEmailAndPasswordOutputModel)
    .mutation(async ({ input, ctx }) => {
      const { email, password } = input;

      const result = await runWithPasswordHashCapacity(() =>
        userService.signInUserWithEmailAndPassword({ email, password }),
      );

      if (!result)
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid email or password." });
      setAuthenticationCookie(ctx, result.token);
      return { id: result.id };
    }),

  logout: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/logout"), tags: TAGS } })
    .input(z.object({}))
    .output(z.object({ success: z.literal(true) }))
    .mutation(async ({ ctx }) => {
      try {
        await userService.revokeUserToken(getAuthenticationCookie(ctx));
      } finally {
        clearAuthenticationCookie(ctx);
      }
      return { success: true as const };
    }),

  getLoggedInUserInfo: authenticatedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/getLoggedInUserInfo"),
        tags: TAGS,
        protect: true,
      },
    })
    .input(getLoggedInUserInfoInputModel)
    .output(getLoggedInUserInfoOutputModel)
    .query(async ({ ctx }) => {
      const { id, email, fullName, profileImageUrl } = ctx.user;

      return {
        id,
        email,
        fullName,
        profileImageUrl,
      };
    }),
});
