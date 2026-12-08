
import assert from "node:assert/strict";
import { evaluateFaithfulness } from "../evaluation/faithfulness-evaluator.js";

async function runTests() {
  console.log("\n========== FAITHFULNESS TEST ==========");

  const retrievedChunks = [
    {
      content: `
        MongoDB indexes improve read performance by reducing
        the amount of data that needs to be examined.

        Indexes consume additional disk storage and can slow
        down write operations.
      `,
    },
  ];

  const answer = `
    MongoDB indexes improve read performance by reducing
    the amount of data that needs to be examined.

    Indexes consume additional disk storage.

    MongoDB indexes automatically encrypt documents.
  `;

  const result = await evaluateFaithfulness(
    answer,
    retrievedChunks
  );

  console.dir(result, { depth: null });

  assert.equal(result.totalClaims, 3);

  assert.equal(result.supportedClaims, 2);

  assert.equal(result.unsupportedClaims, 1);

  assert.equal(result.score, 0.67);

  console.log("\nFAITHFULNESS TEST passed!");
}

runTests().catch(error => {
  console.error("\nFaithfulness test failed:", error);
  process.exitCode = 1;
});
