import "dotenv/config";

const config = {
  port: Number(process.env.PORT || 5000),
  database_url: process.env.DATABASE_URL,
};

export default config;
