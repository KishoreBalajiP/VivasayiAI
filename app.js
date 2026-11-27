import express from "express";
import helmet from "helmet";
import authRoutes from "./src/routes/auth.js";
import chatRoutes from "./src/routes/chat.js";
import chatSessionsRoutes from "./src/routes/chatSessions.js"; // add import for chatSessions routes
import weatherRoutes from "./src/routes/weather.js";
import farmProfileRoutes from "./src/routes/farmProfile.js";
import uploadRoutes from "./src/routes/upload.js";
import claimRoutes from "./src/routes/claims.js"; // F-49 claim lifecycle + evidence
import adminRoutes from "./src/routes/admin.js"; // Phase 10 (E9-S10) — admin exception workflow
import { notFoundHandler, errorHandler } from "./src/middlewares/error.js";
import requireAuth from "./src/middlewares/auth.js";
import { requireRole } from "./src/middlewares/authorize.js";
import corsMiddleware from "./src/middlewares/cors.js";
import { authLimiter, chatLimiter, chatDailyLimiter } from "./src/middlewares/rateLimit.js";
import requestLogger from "./src/middlewares/requestLogger.js";
import ApiResponse from "./src/utils/ApiResponse.js";
import { isDevStorageReceiverEnabled } from "./src/config/env.js";

// Thin, side-effect-free Express app so the same app is used by production (wrapped in
// serverless-http inside index.js) and by the integration tests (imported directly, no DB/Env
// dependency). Env validation + DB connection + serverless wrap live in index.js only.

const app = express();

// Security headers
app.use(helmet());

// Strict CORS (allow-list; supports credentials for httpOnly cookie auth)
app.use(corsMiddleware);

// Request logging + correlation (runs before body-parse so parse errors get a requestId)
app.use(requestLogger);

// ADR-024 (plan A8): the dev-only upload receiver that stands in for S3 presigned URLs in the hermetic
// e2e harness. Imported (dynamically, so the module is never even loaded otherwise) and mounted only
// when isDevStorageReceiverEnabled(): mock storage, not production, not Lambda, DEV_STORAGE_RECEIVER=true.
// It sits before express.json (it reads the raw image body) and before requireAuth (the signed URL is
// the capability, as with S3). In any other configuration /__dev/storage is a 404.
if (isDevStorageReceiverEnabled()) {
  const { default: devStorageRoutes } = await import("./src/routes/devStorage.js");
  app.use("/__dev/storage", devStorageRoutes);
}

app.use(express.json({ limit: "1mb" }));

// Routes
app.get("/", (req, res) => {
  res.json({ message: "Backend is Live!" });
});

// Health check for deployment, uptime monitoring and health checks
app.get("/health", (req, res) => {
  ApiResponse.success(res, "OK", {
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/auth", authLimiter, authRoutes);

// E1-S4/E1-S5: protect all application routes (except auth/health — and root `/` stays a public
// liveness probe). requireAuth validates the session Bearer token (HS256) and populates req.user
// from the token; ownership is scoped by req.user.id (cognitoSub) per E1-S5 (D-35).
app.use(requireAuth);
app.use("/chat", chatLimiter, chatDailyLimiter, chatRoutes);
app.use("/chatsessions", chatSessionsRoutes); // add chatSessions routes
app.use("/weather", weatherRoutes);
app.use("/profile", farmProfileRoutes);
app.use("/upload", uploadRoutes); // E3-S1: multipart image upload transport (behind requireAuth)
app.use("/claims", claimRoutes); // F-49: agricultural loss claim lifecycle + evidence (per-user limiters)

// Phase 10 (E9-S10) — admin endpoints are developer-only exception workflows (D-35/ADR-019). The
// router ALSO applies its own adminLimiter; requireRole("admin") reads the role claim minted in
// the session token at login (services/auth.service.js, utils/token.js) — never a body value.
app.use("/admin", requireRole("admin"), adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;