import { AsyncLocalStorage } from "node:async_hooks";
import type { Request, Response, NextFunction } from "express";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "./schema.js";
import { getEnv } from "../lib/env.js";

export type DB = DrizzleD1Database<typeof schema>;

const dbStorage = new AsyncLocalStorage<DB>();

/**
 * Request-scoped Drizzle D1 database proxy.
 * Each incoming Worker request runs inside AsyncLocalStorage with env.DB.
 */
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const active = dbStorage.getStore();
    if (!active) {
      throw new Error("Database accessed outside of a request scope.");
    }
    const value = Reflect.get(active, prop, active);
    return typeof value === "function" ? value.bind(active) : value;
  },
});

/** Express middleware that binds the Cloudflare D1 database to the request scope. */
export function dbMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.path === "/health" || req.path === "/api/health") {
    next();
    return;
  }

  const d1 = getEnv().DB;
  if (!d1) {
    res.status(500).json({
      ok: false,
      error: "Cloudflare D1 binding 'DB' is not configured.",
    });
    return;
  }

  const requestDb = drizzle(d1 as Parameters<typeof drizzle>[0], { schema });
  dbStorage.run(requestDb, () => next());
}
