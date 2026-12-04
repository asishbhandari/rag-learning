import "dotenv/config";
import pg from 'pg';

const { Pool } = pg;

export const pool = new Pool({
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DATABASE,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

// Verify database connectivity
export async function connectDatabase() {
  try {
    const client = await pool.connect();

    console.log("PostgreSQL connected successfully!");

    client.release();
  } catch (error) {
    console.error("PostgreSQL connection failed:", error.message);
    throw error;
  }
}

