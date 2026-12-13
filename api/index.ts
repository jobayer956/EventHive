import type { Request, Response } from "express";
import app from "../src/app";
import { initDB } from "../src/config/db";

let databaseInitialization: Promise<void> | undefined;

export default async function handler(req: Request, res: Response) {
  databaseInitialization ??= initDB();

  try {
    await databaseInitialization;
  } catch (error) {
    databaseInitialization = undefined;
    throw error;
  }

  return app(req, res);
}
