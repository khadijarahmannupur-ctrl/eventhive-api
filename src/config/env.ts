import dotenv from "dotenv";
dotenv.config();

const getRequiredEnv = (key: "DATABASE_URL" | "JWT_SECRET") => {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
};

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  DATABASE_URL: getRequiredEnv("DATABASE_URL"),
  JWT_SECRET: getRequiredEnv("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
};
