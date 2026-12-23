declare module "cloudflare:node" {
  export function httpServerHandler(
    serverOrOptions: { port: number } | unknown
  ): {
    fetch(request: Request, env: unknown, ctx: unknown): Response | Promise<Response>;
  };
}

declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
