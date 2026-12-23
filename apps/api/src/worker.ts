import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";
import app from "./app.js";
import { setEnvProvider, type AppEnv } from "./lib/env.js";

// Wire Cloudflare Worker runtime bindings (HYPERDRIVE, UPLOADS_BUCKET, secrets, vars)
setEnvProvider(() => env as unknown as AppEnv);

const WORKER_PORT = 8080;
app.listen(WORKER_PORT);

export default httpServerHandler({ port: WORKER_PORT });
