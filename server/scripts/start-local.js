const { MongoMemoryServer } = require("mongodb-memory-server");
const { spawn } = require("child_process");
const { randomBytes } = require("crypto");

async function main() {
  process.env.MONGOMS_STARTUP_TIMEOUT ||= "60000";
  const mongod = await MongoMemoryServer.create({
    instance: { dbName: "linksecure" },
  });
  const uri = mongod.getUri();
  const child = spawn(process.execPath, ["dist/server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "development",
      MONGO_URI: uri,
      JWT_SECRET: randomBytes(32).toString("hex"),
      STORAGE_TYPE: "local",
      BASE_URL: "http://localhost:5000",
      PUBLIC_URL: "http://localhost:5000",
      FRONTEND_URL: "http://localhost:8080",
    },
    stdio: "inherit",
  });

  let stopping = false;
  const stop = async (signal) => {
    if (stopping) return;
    stopping = true;
    if (child.exitCode === null) child.kill(signal);
    await mongod.stop();
  };
  process.on("SIGINT", () => { void stop("SIGINT"); });
  process.on("SIGTERM", () => { void stop("SIGTERM"); });
  child.on("error", async (error) => {
    console.error("Failed to start backend process:", error.message);
    await stop("SIGTERM");
    process.exitCode = 1;
  });
  child.on("exit", async (code, signal) => {
    if (!stopping) stopping = true;
    await mongod.stop();
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}

main().catch((error) => {
  console.error("Failed to start local MongoDB and server:", error.message);
  process.exit(1);
});
