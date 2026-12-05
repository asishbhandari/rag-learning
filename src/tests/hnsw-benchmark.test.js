
import { pool } from "../config/database.js";

const DIMENSIONS = 768;
const TOP_K = 10;
const ITERATIONS = 20;

function generateRandomVector() {
  return Array.from(
    { length: DIMENSIONS },
    () => Math.random() * 2 - 1
  );
}

async function measureQuery(client, queryVector, exact) {
  if (exact) {
    await client.query("SET enable_indexscan = off");
    await client.query("SET enable_bitmapscan = off");
    await client.query("SET enable_seqscan = on");
  } else {
    await client.query("SET enable_indexscan = on");
    await client.query("SET enable_bitmapscan = off");
    await client.query("SET enable_seqscan = off");
    await client.query("SET hnsw.ef_search = 400");
  }

  const start = performance.now();

  const result = await client.query(
    `
      SELECT id
      FROM vector_benchmark
      ORDER BY embedding <=> $1::vector
      LIMIT $2
    `,
    [JSON.stringify(queryVector), TOP_K]
  );

  return {
    ids: result.rows.map((row) => row.id),
    latency: performance.now() - start,
  };
}

async function testHnswBenchmark() {
  const client = await pool.connect();

    // await client.query("SET enable_indexscan = on");
    // await client.query("SET enable_bitmapscan = off");
    // await client.query("SET enable_seqscan = off");

    // const sampleVector = generateRandomVector();

    // const plan = await client.query(
    // `
    //     EXPLAIN (ANALYZE, BUFFERS)
    //     SELECT id
    //     FROM vector_benchmark
    //     ORDER BY embedding <=> $1::vector
    //     LIMIT 10
    // `,
    // [JSON.stringify(sampleVector)]
    // );

    // console.log("\n========== HNSW EXECUTION PLAN ==========\n");

    // console.log(
    // plan.rows.map((row) => row["QUERY PLAN"]).join("\n")
    // );

  try {
    // Warm up both search paths before measurement.
    const warmupVector = generateRandomVector();

    await measureQuery(client, warmupVector, true);
    await measureQuery(client, warmupVector, false);

    const timings = [];
    let totalRecall = 0;

    for (let i = 0; i < ITERATIONS; i++) {
      const queryVector = generateRandomVector();

      const exact = await measureQuery(
        client,
        queryVector,
        true
      );

      const approximate = await measureQuery(
        client,
        queryVector,
        false
      );

      const exactIds = new Set(exact.ids);

      const matchingResults = approximate.ids.filter(
        (id) => exactIds.has(id)
      ).length;

      totalRecall += matchingResults / TOP_K;

      timings.push({
        exactLatency: exact.latency,
        hnswLatency: approximate.latency,
      });
    }

    const avgExact =
      timings.reduce((sum, item) => sum + item.exactLatency, 0) /
      ITERATIONS;

    const avgHnsw =
      timings.reduce((sum, item) => sum + item.hnswLatency, 0) /
      ITERATIONS;

    const avgRecall = totalRecall / ITERATIONS;

    console.log("\n========== HNSW BENCHMARK ==========");
    console.log("Dataset size: 5000 vectors");
    console.log("Iterations:", ITERATIONS);
    console.log("Average exact latency:", avgExact.toFixed(3), "ms");
    console.log("Average HNSW latency:", avgHnsw.toFixed(3), "ms");
    console.log("Average Recall@10:", (avgRecall * 100).toFixed(2), "%");

  } finally {
    client.release();
    await pool.end();
  }
}

testHnswBenchmark().catch((error) => {
  console.error("HNSW benchmark failed:", error);
  process.exitCode = 1;
});
