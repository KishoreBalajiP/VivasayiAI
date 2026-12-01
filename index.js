import app from "./app.js";
import { connectDB } from "./src/config/db.js";
import { env, validateEnv, assertProductionSafety, SERVER_REQUIRED } from "./src/config/env.js";
import logger from "./src/utils/logger.js";
import serverless from "serverless-http";
import { assertPolicyConfigured } from "./src/config/verificationPolicy.js";

validateEnv(SERVER_REQUIRED);
// ADR-024: a production process (NODE_ENV=production or Lambda) refuses to boot with any mock mode or
// the dev upload receiver configured.
assertProductionSafety();
// Fail at boot, not at the first claim, when CLAIM_VERIFICATION_POLICY names an unknown policy.
assertPolicyConfigured();

// MongoDB connection
await connectDB();

// Local development: AWS Lambda sets AWS_LAMBDA_FUNCTION_NAME, so outside Lambda `npm run dev` /
// `npm start` actually serve HTTP on PORT. Previously the listen call was commented out, so those
// scripts connected to MongoDB and then idled without accepting requests.
if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  const port = env.port || 8000;
  app.listen(port, () => logger.info({ port }, "Server listening"));
}

// Lambda server
export const handler = serverless(app);

// ADR-021/ADR-022: scheduled worker. An EventBridge rule (infra/verification-worker.yaml, DISABLED
// until the owner enables it; see docs/engineering/WORKER_RUNBOOK.md) invokes this handler to run
// queued verification steps and the recovery sweeps without waiting for a request. Each run stops
// 10 s before its timeout and tags its job logs with the invocation's awsRequestId.
// Imported on use so the API's cold start does not load the claim pipeline.
export const worker = async (event, context) => {
  const { handleScheduledWorker } = await import("./src/services/verificationWorker.service.js");
  return handleScheduledWorker(event, context);
};
