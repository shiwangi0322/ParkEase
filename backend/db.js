
const { Pool, types } = require("pg");
require("dotenv").config({ quiet: true });

// Keep PostgreSQL DATE values in YYYY-MM-DD format.
// This prevents timezone-related date changes.
types.setTypeParser(1082, (value) => value);

// PostgreSQL connection pool
const pool = new Pool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || "parkease",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "",

  // SSL configuration for Render PostgreSQL
  ssl:
    process.env.DB_SSL === "true"
      ? {
          rejectUnauthorized: false,
        }
      : false,

  // Connection pool settings
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Handle unexpected pool errors
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

// Export pool for controllers and routes
module.exports = pool;
