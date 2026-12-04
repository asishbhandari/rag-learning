
import assert from "node:assert/strict";
import { pool, connectDatabase } from "../config/database.js";

async function testDatabase() {
  try {
    await connectDatabase();

    const result = await pool.query(`
      SELECT
        current_database() AS database,
        current_user AS user,
        NOW() AS current_time,
        extversion AS vector_version
      FROM pg_extension
      WHERE extname = 'vector';
    `);

    assert.equal(result.rows.length, 1);

    console.log("\nDatabase details:");
    console.log(result.rows[0]);

    console.log("\nPostgreSQL connection test passed!");
  } finally {
    await pool.end();
  }
}

testDatabase().catch((error) => {
  console.error("Database test failed:", error);
  process.exitCode = 1;
});
