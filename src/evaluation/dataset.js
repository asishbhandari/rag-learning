
export const evaluationDataset = [
  {
    id: "mongodb-indexes-001",

    question:
      "Why do MongoDB indexes improve read performance, and what are their disadvantages?",

    referenceAnswer:
      "MongoDB indexes improve read performance by allowing the database to locate matching documents without scanning the entire collection. Indexes require additional disk storage and can slow down write operations because indexes must be updated when documents are inserted, updated, or deleted.",

    answer:
      "MongoDB indexes improve read performance because they help the database find matching documents without scanning every document in a collection. However, indexes consume additional disk space and can slow down writes because the database must update the indexes when documents change.",

    retrievedChunks: [
      {
        content:
          "MongoDB indexes are data structures that help the database locate documents efficiently. Without an appropriate index, MongoDB may perform a collection scan. An index can reduce the number of documents examined during a query."
      },
      {
        content:
          "Indexes require additional disk storage. The amount of storage depends on the indexed fields and the number of documents."
      },
      {
        content:
          "When documents are inserted, updated, or deleted, MongoDB may need to update the corresponding indexes. This additional work can reduce write performance."
      }
    ]
  }
];
