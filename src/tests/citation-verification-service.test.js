
import assert from "node:assert/strict";
import {
  verifyCitations,
} from "../services/citation-verification.service.js";

const retrievedChunks = [
  {
    content:
      "MongoDB indexes improve read performance by reducing collection scans. " +
      "Indexes consume additional disk storage and can slow down write operations.",
  },
  {
    content:
      "A compound index contains multiple fields. " +
      "The order of fields matters for query and sort patterns.",
  },
];

async function runVerificationTest(name, answer, expectedBehavior) {
  console.log(`\n========== ${name} ==========\n`);

  const result = await verifyCitations(answer, retrievedChunks);

  console.dir(result, { depth: null });

  assert.ok(result.claims.length > 0);

  for (const claim of result.claims) {
    assert.ok(
      ["supported", "unsupported", "uncertain"].includes(claim.status)
    );
  }

  if (expectedBehavior === "supported") {
    assert.equal(
      result.isValid,
      true,
      "Expected all claims to be supported"
    );
  }

  if (expectedBehavior === "not-supported") {
    assert.equal(
      result.isValid,
      false,
      "Expected at least one claim to be unsupported or uncertain"
    );

    assert.ok(
      result.claims.some(
        claim => claim.status !== "supported"
      ),
      "Expected at least one non-supported claim"
    );
  }

  console.log(`${name} passed!`);
}

async function runTests() {
  // Test 1: Claims supported by the retrieved sources.
  await runVerificationTest(
    "SUPPORTED CLAIM TEST",
    `
      MongoDB indexes improve read performance by reducing collection scans [Source 1].
      Indexes consume additional disk storage [Source 1].
      Compound indexes contain multiple fields [Source 2].
    `,
    "supported"
  );

  // Test 2: A claim that has no supporting evidence.
  await runVerificationTest(
    "UNSUPPORTED CLAIM TEST",
    `
      MongoDB indexes automatically encrypt every document in a collection [Source 1].
    `,
    "not-supported"
  );

  // Test 3: An exaggerated universal claim.
  await runVerificationTest(
    "UNCERTAIN CLAIM TEST",
    `
      MongoDB indexes improve every possible database query [Source 1].
    `,
    "not-supported"
  );


  console.log("\n========== UNCITED CLAIM TEST ==========");

  const uncitedResult = await verifyCitations(
    `
    MongoDB indexes improve read performance by reducing collection scans. [Source 1]

    Indexes automatically compress all documents before storing them.
    `,
    [
      {
        content: `
          MongoDB indexes improve read performance by reducing collection scans.
          Indexes consume additional disk storage and can slow down write operations.
        `,
      },
    ]
  );

  console.dir(uncitedResult, { depth: null });

  assert.equal(uncitedResult.isValid, false);

  assert.ok(
    uncitedResult.coverage.unsupportedClaims >= 1,
    "Expected at least one unsupported claim"
  );

  assert.ok(
    uncitedResult.claims.some(
      claim => claim.citations.length === 0 &&
        claim.status === "unsupported"
    ),
    "Expected the uncited factual claim to be unsupported"
  );

  console.log("UNCITED CLAIM TEST passed!");


  console.log("\nAll semantic citation verification tests passed!");
}

runTests().catch(error => {
  console.error("\nSemantic verification tests failed:", error);
  process.exitCode = 1;
});
