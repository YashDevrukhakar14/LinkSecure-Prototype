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

console.log("Session JWT issuer, audience, subject, and signature checks passed");
