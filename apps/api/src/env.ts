import { z } from "zod";

const envSchema = z.object({
  WEB_ORIGIN: z.url().default("http://localhost:3000"),
  PORT: z.string().optional(),
  NODE_ENV: z.enum(["development", "production", "prod"]).default("development"),
  BASE_URL: z.url().default("http://localhost:8000"),
});

function createEnv(env: NodeJS.ProcessEnv) {
  const safeParseResult = envSchema.safeParse(env);
  if (!safeParseResult.success) throw new Error(safeParseResult.error.message);
  return safeParseResult.data;
}

export const env = createEnv(process.env);
