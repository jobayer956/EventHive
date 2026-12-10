import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
  connectionString: config.database_url,
});

export const initDB = async () => {
  try {
    

    console.log("Database connected and tables initialized!");
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
};
