import type { ErrorRequestHandler, RequestHandler } from "../http/types";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError } from "../utils/appError";

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next,
) => {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof ZodError) {
    statusCode = 400;
    errors = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    message = error.issues[0]?.message || "Invalid request data";
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    const validationMessages = Object.values(error.errors).map((item) => item.message);
    errors = validationMessages;
    message = validationMessages[0] || "Invalid request data";
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = "Invalid identifier";
  } else if (error instanceof jwt.TokenExpiredError) {
    statusCode = 401;
    message = "Token has expired";
  } else if (error instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    message = "Invalid token";
  } else if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    statusCode = 409;
    const keyPattern = (error as { keyPattern?: Record<string, unknown> }).keyPattern;
    const duplicateField = keyPattern ? Object.keys(keyPattern)[0] : undefined;
    message =
      duplicateField === "email"
        ? "An account with this email already exists"
        : duplicateField
          ? `A record with this ${duplicateField} already exists`
          : "Duplicate record already exists";
  }

  if (statusCode === 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.NODE_ENV !== "production" && error instanceof Error
      ? { stack: error.stack }
      : {}),
  });
};
