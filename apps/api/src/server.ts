import express from "express";
import { logger } from "@repo/logger";
import cors from "cors";

import * as trpcExpress from "@trpc/server/adapters/express";
import { generateOpenApiDocument, createOpenApiExpressMiddleware } from "trpc-to-openapi";
import { apiReference } from "@scalar/express-api-reference";
import cookieParser from "cookie-parser";

import { serverRouter, createContext } from "@repo/trpc/server";

import { env } from "./env";

export const app = express();
const openApiDocument = generateOpenApiDocument(serverRouter, {
  title: "ForForms OpenAPI",
  version: "1.0.0",
  baseUrl: env.BASE_URL.concat("/api"),
});

const trustedOrigins = new Set([new URL(env.WEB_ORIGIN).origin, new URL(env.BASE_URL).origin]);

app.use(
  cors({
    origin: (origin, callback) =>
      callback(null, origin !== undefined && trustedOrigins.has(origin)),
    credentials: true,
  }),
);

app.use(["/api", "/trpc"], (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  const origin = req.get("Origin");
  if (origin && !trustedOrigins.has(origin) && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    res.status(403).json({ message: "Origin is not allowed." });
    return;
  }
  next();
});

app.use(cookieParser());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  return res.json({ message: "ForForms is up and running..." });
});

app.get("/health", (req, res) => {
  return res.json({ message: "ForForms server is healthy", healthy: true });
});

logger.debug(`openapi.json: ${env.BASE_URL}/openapi.json`);
app.get("/openapi.json", (req, res) => {
  return res.json(openApiDocument);
});

logger.debug(`docs: ${env.BASE_URL}/docs`);
app.use("/docs", apiReference({ url: "/openapi.json" }));

app.use(
  "/api",
  createOpenApiExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

export default app;
