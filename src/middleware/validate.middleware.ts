import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

type FieldError = { field: string; message: string };

// ---------- helper ----------
const isNonEmptyString = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;

const isInt = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v);

const isValidEmail = (v: unknown): v is string =>
  typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const isValidDate = (v: unknown): v is string =>
  typeof v === "string" && !Number.isNaN(Date.parse(v));

const getBody = (req: Request): Record<string, any> =>
  req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};

const throwIfErrors = (errors: FieldError[]) => {
  if (errors.length > 0) throw new AppError(400, "Validation Error", errors);
};

// ---------- id validation ----------
export const parseId = (value: string | string[] | undefined): number => {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Invalid id" },
    ]);
  }
  return n;
};

// ---------- auth ----------
export const validateSignup = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const b = getBody(req);
  const errors: FieldError[] = [];

  if (!isNonEmptyString(b.name))
    errors.push({ field: "name", message: "Name is required" });
  if (!isValidEmail(b.email))
    errors.push({ field: "email", message: "Valid email is required" });
  if (!isNonEmptyString(b.password))
    errors.push({ field: "password", message: "Password is required" });
  if (b.role !== undefined && b.role !== "attendee" && b.role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer",
    });
  }
  throwIfErrors(errors);

  req.body = {
    name: b.name.trim(),
    email: b.email.trim().toLowerCase(),
    password: b.password,
    role: b.role,
  };
  next();
};

export const validateLogin = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const b = getBody(req);
  const errors: FieldError[] = [];

  if (!isValidEmail(b.email))
    errors.push({ field: "email", message: "Valid email is required" });
  if (!isNonEmptyString(b.password))
    errors.push({ field: "password", message: "Password is required" });
  throwIfErrors(errors);

  req.body = { email: b.email.trim().toLowerCase(), password: b.password };
  next();
};

// ---------- event ----------
const eventRules: Record<string, (v: unknown) => string | null> = {
  title: (v) => (isNonEmptyString(v) ? null : "Title is required"),
  description: (v) => (isNonEmptyString(v) ? null : "Description is required"),
  category: (v) => (isNonEmptyString(v) ? null : "Category is required"),
  date: (v) => (isValidDate(v) ? null : "Date must be a valid date"),
  location: (v) => (isNonEmptyString(v) ? null : "Location is required"),
  total_seats: (v) =>
    isInt(v) && v > 0 && v <= 2147483647
      ? null
      : "total_seats must be an integer greater than 0",
  price: (v) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 99999999.99
      ? null
      : "price must be a number, 0 or greater",
};

export const validateCreateEvent = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const b = getBody(req);
  const errors: FieldError[] = [];

  for (const [key, rule] of Object.entries(eventRules)) {
    const msg = rule(b[key]);
    if (msg) errors.push({ field: key, message: msg });
  }
  throwIfErrors(errors);
  next();
};

export const validateUpdateEvent = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const b = getBody(req);
  const errors: FieldError[] = [];

  const present = Object.entries(eventRules).filter(
    ([key]) => b[key] !== undefined,
  );
  if (present.length === 0) {
    errors.push({ field: "body", message: "At least one field is required" });
  }
  for (const [key, rule] of present) {
    const msg = rule(b[key]);
    if (msg) errors.push({ field: key, message: msg });
  }
  throwIfErrors(errors);
  next();
};

// ---------- booking ----------
export const validateCreateBooking = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const b = getBody(req);
  const errors: FieldError[] = [];

  if (!isInt(b.event_id) || b.event_id <= 0 || b.event_id > 2147483647) {
    errors.push({
      field: "event_id",
      message: "event_id must be a positive integer",
    });
  }
  if (
    !isInt(b.tickets_booked) ||
    b.tickets_booked < 1 ||
    b.tickets_booked > 2147483647
  ) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }
  throwIfErrors(errors);
  next();
};
