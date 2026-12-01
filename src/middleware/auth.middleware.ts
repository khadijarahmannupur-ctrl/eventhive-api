import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;
  if (!header) throw new AppError(401, "Authentication required");

  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : header.trim();
  if (!token) throw new AppError(401, "Authentication required");

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === "string" ||
      !Number.isInteger(decoded.id) ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      throw new Error("Invalid token payload");
    }
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }
};

export const authorize = (...roles: string[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to perform this action");
    }
    next();
  };
