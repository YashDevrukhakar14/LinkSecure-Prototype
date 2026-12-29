import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";

export const SESSION_ISSUER = "linksecure";
export const SESSION_AUDIENCE = "linksecure-api";

export interface SessionPayload extends JwtPayload {
  sub: string;
  email: string;
}

export function getSessionJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT secret is not configured");
  }
  if (secret.length < 32) {
    throw new Error("JWT secret must contain at least 32 characters");
  }
  return secret;
}

export function signSessionToken(userId: string, email: string): string {
  const options: SignOptions = {
    subject: userId,
    issuer: SESSION_ISSUER,
    audience: SESSION_AUDIENCE,
    expiresIn: "7d"
  };

  return jwt.sign({ email }, getSessionJwtSecret(), options);
}

export function verifySessionToken(token: string): SessionPayload {
  const payload = jwt.verify(token, getSessionJwtSecret(), {
    issuer: SESSION_ISSUER,
    audience: SESSION_AUDIENCE
  });

  if (typeof payload === "string" || typeof payload.sub !== "string" || !payload.sub) {
    throw new jwt.JsonWebTokenError("Invalid session payload");
  }
  if (typeof payload.email !== "string" || !payload.email) {
    throw new jwt.JsonWebTokenError("Invalid session payload");
  }

  return payload as SessionPayload;
}
