
export const documents = [
  {
    id: "doc_1",
    title: "Node.js Event Loop",
    text: `
      Node.js uses an event loop to handle asynchronous operations.
      It allows Node.js to perform non-blocking I/O operations
      even though JavaScript execution uses a single main thread.

      When an I/O operation completes, its callback can be scheduled
      to execute. This allows Node.js applications to handle many
      concurrent connections efficiently.
    `
  },
  {
    id: "doc_2",
    title: "MongoDB Indexing",
    text: `
      MongoDB indexes improve query performance by reducing the
      number of documents the database needs to scan.

      Without indexes, MongoDB may perform a collection scan.
      Indexes improve reads but require additional storage and
      increase write overhead because indexes must be maintained.
    `
  },
  {
    id: "doc_3",
    title: "Redis Caching",
    text: `
      Redis is an in-memory data store frequently used for caching.
      It stores data in memory, providing very low latency access.

      Caching can reduce database load and improve application
      response times. Cache invalidation is a challenge when
      underlying data changes.
    `
  },
  {
    id: "doc_4",
    title: "Database Sharding",
    text: `
      Sharding distributes data across multiple database servers.
      It helps horizontally scale a database when one server cannot
      handle the storage or throughput requirements.

      Choosing a shard key is important because poor shard key
      selection can cause uneven data distribution and hotspots.
    `
  },
  {
    id: "doc_5",
    title: "Message Queues",
    text: `
      Message queues help process asynchronous tasks.
      Producers add jobs to a queue, and consumers or workers
      process those jobs independently.

      Queues help smooth traffic spikes, isolate failures, and
      allow retrying failed jobs without blocking user requests.
    `
  }
];
