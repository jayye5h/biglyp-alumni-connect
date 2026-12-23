export interface R2ObjectBodyLike {
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string };
}

export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | ReadableStream | string | Blob,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
}

export interface AppEnv {
  DB?: unknown; // Cloudflare D1Database binding
  UPLOADS_BUCKET?: R2BucketLike;
  JWT_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  WEB_URL?: string;
  NODE_ENV?: string;
  DEMO_MODE?: string;
}

let envProvider: (() => AppEnv) | null = null;

/** Register a dynamic env provider (used by the Cloudflare Worker entry). */
export function setEnvProvider(provider: () => AppEnv) {
  envProvider = provider;
}

/** Read runtime bindings in Cloudflare Workers or process.env in Node.js. */
export function getEnv(): AppEnv {
  if (envProvider) {
    return envProvider();
  }
  return process.env as AppEnv;
}

export function isDemoMode(): boolean {
  const env = getEnv();
  return (
    env.DEMO_MODE === "true" ||
    !env.RESEND_API_KEY ||
    env.RESEND_API_KEY.startsWith("re_xxx")
  );
}
