const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const jwt = require("jsonwebtoken");
const LinkMapping = require("../dist/models/LinkMapping").default;
const linksRouter = require("../dist/routes/links").default;

async function main() {
  process.env.MONGOMS_STARTUP_TIMEOUT ||= "60000";
  const mongo = await MongoMemoryServer.create({ instance: { dbName: "linksecure-security-test" } });
  let server;

  try {
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    await mongoose.connect(mongo.getUri());
    await LinkMapping.create({
      short_code: "REVOKE01",
      blob_path: "private.pdf",
      owner_id: new mongoose.Types.ObjectId().toString(),
      expires_at: new Date(Date.now() + 60_000),
      is_active: false,
      status: "revoked"
    });

    const app = express();
    app.use(express.json());
    app.use("/api/links", linksRouter);
    server = await new Promise((resolve) => {
      const listeningServer = app.listen(0, "127.0.0.1", () => resolve(listeningServer));
    });
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const revokedResponse = await fetch(`${baseUrl}/api/links/REVOKE01/verify-token`);
    assert.equal(revokedResponse.status, 410, "revoked links must never generate a download redirect");

    const unauthenticatedCreate = await fetch(`${baseUrl}/api/links/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blob_path: "someone-elses-file.pdf" })
    });
    assert.equal(unauthenticatedCreate.status, 401, "short-link creation must require authentication");

    const userId = new mongoose.Types.ObjectId().toString();
    const token = jwt.sign({ sub: userId, email: "security-test@example.invalid" }, process.env.JWT_SECRET);
    const arbitraryPathCreate = await fetch(`${baseUrl}/api/links/create`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ blob_path: "someone-elses-file.pdf" })
    });
    assert.equal(arbitraryPathCreate.status, 404, "users must only share files present in their own file records");

    let rateLimitResponse;
    for (let attempt = 0; attempt < 16; attempt += 1) {
      rateLimitResponse = await fetch(`${baseUrl}/api/links/verify/UNKNOWN1`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: "incorrect" })
      });
    }
    assert.equal(rateLimitResponse.status, 429, "password verification attempts must be rate limited");

    console.log(JSON.stringify({
      revokedLinkRejected: "passed",
      unauthenticatedLinkCreationRejected: "passed",
      arbitraryBlobPathRejected: "passed",
      passwordAttemptsRateLimited: "passed"
    }, null, 2));
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
