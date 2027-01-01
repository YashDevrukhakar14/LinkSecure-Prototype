const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "linksecure-test-secret-with-32-plus-characters";
const {
  signSessionToken,
  verifySessionToken,
  SESSION_ISSUER,
  SESSION_AUDIENCE
} = require("../dist/config/sessionAuth");

const userId = "507f1f77bcf86cd799439011";
const token = signSessionToken(userId, "user@example.com");
const payload = verifySessionToken(token);

assert.equal(payload.sub, userId);
assert.equal(payload.email, "user@example.com");
assert.equal(payload.iss, SESSION_ISSUER);
assert.equal(payload.aud, SESSION_AUDIENCE);

assert.throws(() => verifySessionToken(jwt.sign(
  { sub: userId, email: "user@example.com" },
  process.env.JWT_SECRET,
  { issuer: "different-service", audience: SESSION_AUDIENCE }
)));

assert.throws(() => verifySessionToken(jwt.sign(
  { sub: userId, email: "user@example.com" },
  process.env.JWT_SECRET,
  { issuer: SESSION_ISSUER, audience: "wrong-audience" }
)));

assert.throws(() => verifySessionToken(jwt.sign(
  { sub: userId, email: "user@example.com" },
  "a-completely-different-32-plus-char-secret",
  { issuer: SESSION_ISSUER, audience: SESSION_AUDIENCE }
)));

const { getSessionJwtSecret } = require("../dist/config/sessionAuth");
const originalSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "too-short";
assert.throws(() => getSessionJwtSecret(), /at least 32 characters/);
process.env.JWT_SECRET = originalSecret;

console.log("Session JWT issuer, audience, subject, secret-length, and signature checks passed");
