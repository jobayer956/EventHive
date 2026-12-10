import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import AppError from "../utils/AppError";
import type { UserRole } from "../modules/auth/auth.interface";

const auth = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization) {
      throw new AppError("Unauthorized", 401);
    }

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : authorization.trim();

    if (!token || !config.jwt_secret) {
      throw new AppError("Unauthorized", 401);
    }

    try {
      const decoded = jwt.verify(token, config.jwt_secret);

      if (
        typeof decoded === "string" ||
        !Number.isInteger(decoded.id) ||
        decoded.id <= 0 ||
        (decoded.role !== "attendee" && decoded.role !== "organizer")
      ) {
        throw new AppError("Unauthorized", 401);
      }

      req.user = {
        id: decoded.id,
        role: decoded.role,
      };
    } catch {
      throw new AppError("Unauthorized", 401);
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      throw new AppError("Forbidden", 403);
    }

    next();
  };
};

export default auth;
