import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  let decoded;
  try {
    decoded = jwt.verify(header.slice(7), env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
  if (typeof decoded === "string" || typeof decoded.sub !== "string") {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
  try {
    const user = await User.findById(decoded.sub).select("role").lean();
    if (!user) return res.status(401).json({ error: "Invalid or expired token" });
    req.user = { sub: user._id.toString(), role: user.role };
    return next();
  } catch (error) {
    return next(error);
  }
}
