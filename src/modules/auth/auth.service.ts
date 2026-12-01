import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { ILoginPayload, ISignupPayload } from "./auth.interface";

export const signup = async (b: ISignupPayload) => {
  const exists = await pool.query("SELECT id FROM users WHERE email = $1", [
    b.email,
  ]);
  if (exists.rows.length) throw new AppError(409, "Email already registered");

  const hash = await bcrypt.hash(b.password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [b.name, b.email, hash, b.role ?? "attendee"],
  );
  return rows[0];
};

export const login = async (b: ILoginPayload) => {
  const { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [
    b.email,
  ]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(b.password, user.password));
  if (!ok) throw new AppError(401, "Invalid email or password");

  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  };

  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_SECRET,
    options,
  );
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};
