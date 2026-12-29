import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { verifySessionToken } from "../config/sessionAuth";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = verifySessionToken(token);
    if (!mongoose.Types.ObjectId.isValid(payload.sub)) {
      return res.status(401).json({ message: "Invalid token subject" });
    }
    (req as any).user = {
      id: payload.sub,
      email: payload.email
    };
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}


