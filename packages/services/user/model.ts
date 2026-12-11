import { z } from "zod";

export const createUserWithEmailAndPasswordInput = z.object({
  fullName: z.string().trim().min(1).max(80).describe("Full name of the user"),
  email: z.email().max(255).describe("email address of the user"),
  password: z.string().min(8).describe("password of the user"),
});

export type CreateUserWithEmailAndPasswordInputType = z.infer<
  typeof createUserWithEmailAndPasswordInput
>;

export const generateUserTokenPayload = z.object({
  id: z.uuid().describe("uuid of the user"),
});

export type GenerateUserTokenPayloadType = z.infer<typeof generateUserTokenPayload>;

export const signInUserWithEmailAndPasswordInput = z.object({
  email: z.email().describe("email of the user"),
  password: z.string().describe("password of the user"),
});

export type SignInUserWithEmailAndPasswordInputType = z.infer<
  typeof signInUserWithEmailAndPasswordInput
>;
