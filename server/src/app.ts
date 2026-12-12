import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";
import {
  apiRateLimit,
  applySecurityHeaders,
  enforceCsrfOrigin,
} from "./middleware/security.middleware.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");

  app.use(applySecurityHeaders);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "15mb" }));
  app.use(cookieParser());
  app.use(enforceCsrfOrigin);

  app.use("/api", apiRateLimit, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
