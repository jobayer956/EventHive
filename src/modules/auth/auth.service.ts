import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import config from "../../config/env";
import AppError from "../../utils/AppError";
import type { ISignup, ILogin, IUser } from "./auth.interface";

const registerUserIntoDB = async (payload: ISignup) => {
  const { name, email, password, role = "attendee" } = payload;

  const errors: { field: string; message: string }[] = [];

  if (typeof name !== "string" || !name.trim()) {
    errors.push({
      field: "name",
      message: "Name is required",
    });
  }

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    errors.push({
      field: "email",
      message: "Invalid email address",
    });
  }

  if (typeof password !== "string" || !password.trim()) {
    errors.push({
      field: "password",
      message: "Password is required",
    });
  }

  if (role !== "attendee" && role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer",
    });
  }

  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await pool.query(
    `
    SELECT id FROM users WHERE email = $1
    `,
    [normalizedEmail],
  );

  if ((existingUser.rowCount ?? 0) > 0) {
    throw new AppError("Email already registered", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query(
      `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role, created_at, updated_at
      `,
      [name.trim(), normalizedEmail, hashedPassword, role],
    );

    return result.rows[0];
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError("Email already registered", 409);
    }

    throw error;
  }
};

const loginUserIntoDB = async (payload: ILogin) => {
  const { email, password } = payload;

  const errors: { field: string; message: string }[] = [];

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    errors.push({
      field: "email",
      message: "Invalid email address",
    });
  }

  if (typeof password !== "string" || !password.trim()) {
    errors.push({
      field: "password",
      message: "Password is required",
    });
  }

  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const result = await pool.query<IUser & { password: string }>(
    `
    SELECT id, name, email, password, role
    FROM users
    WHERE email = $1
    `,
    [email.trim().toLowerCase()],
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const matchPassword = await bcrypt.compare(password, user.password);

  if (!matchPassword) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!config.jwt_secret || !config.jwt_expires_in) {
    throw new Error("JWT configuration is missing");
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  
const options: SignOptions = {
  expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
};

const token = jwt.sign(jwtPayload, config.jwt_secret, options);


  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  registerUserIntoDB,
  loginUserIntoDB,
};
