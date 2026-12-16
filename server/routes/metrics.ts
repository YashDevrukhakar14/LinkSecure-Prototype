import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { performance } from "perf_hooks";

let activeRequestsCount = 0;

export function activeRequestsMiddleware(_req: Request, res: Response, next: NextFunction): void {
  activeRequestsCount++;
  res.on("finish", () => {
    activeRequestsCount = Math.max(0, activeRequestsCount - 1);
  });
  next();
}

function getEventLoopLag(): Promise<number> {
  const started = performance.now();
  return new Promise((resolve) => setImmediate(() => resolve(Number((performance.now() - started).toFixed(2)))));
}

async function getDatabaseMetrics(): Promise<{ status: string; latencyMs: number }> {
  const stateMap: Record<number, string> = { 0: "DISCONNECTED", 1: "CONNECTED", 2: "CONNECTING", 3: "DISCONNECTING" };
  const readyState = mongoose.connection.readyState;
  const status = stateMap[readyState] || "UNKNOWN";
  if (readyState !== 1 || !mongoose.connection.db) return { status, latencyMs: -1 };
  try {
    const started = performance.now();
    await mongoose.connection.db.admin().ping();
    return { status, latencyMs: Number((performance.now() - started).toFixed(2)) };
  } catch {
    return { status: "DEGRADED", latencyMs: -1 };
  }
}

export async function metricsHandler(_req: Request, res: Response): Promise<void> {
  const memory = process.memoryUsage();
  const lag = await getEventLoopLag();
  const database = await getDatabaseMetrics();
  const status = database.status === "CONNECTED" && lag <= 500 ? "UP" : database.status === "DISCONNECTED" ? "DOWN" : "DEGRADED";
  res.status(status === "DOWN" ? 503 : 200).json({
    status,
    app: {
      version: process.env.APP_VERSION || "1.0.0",
      environment: process.env.NODE_ENV || "development",
      uptimeSeconds: Math.floor(process.uptime()),
    },
    performance: {
      memoryHeapMB: Number((memory.heapUsed / 1024 / 1024).toFixed(2)),
      memoryRssMB: Number((memory.rss / 1024 / 1024).toFixed(2)),
      eventLoopLagMs: lag,
      activeRequests: activeRequestsCount,
    },
    dependencies: { database },
  });
}
