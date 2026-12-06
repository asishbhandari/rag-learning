
import assert from "node:assert/strict";

// Expected verification result structure
function evaluateVerificationResult(result) {
  assert.equal(typeof result.isValid, "boolean");
  assert.ok(Array.isArray(result.claims));

  for (const claim of result.claims) {
    assert.equal(typeof claim.claim, "string");
    assert.ok(Array.isArray(claim.citations));

    assert.ok(
      ["supported", "unsupported", "uncertain"].includes(
        claim.status
      )
    );

    assert.equal(typeof claim.reason, "string");
  }

  return true;
}

// Test 1: All claims are supported
{
  const result = {
    isValid: true,
    claims: [
      {
        claim: "Indexes consume additional disk storage.",
        citations: [1],
        status: "supported",
        reason: "Source 1 explicitly mentions additional disk storage.",
      },
    ],
  };

  assert.equal(evaluateVerificationResult(result), true);
}

// Test 2: A claim is unsupported
{
  const result = {
    isValid: false,
    claims: [
      {
        claim: "Indexes cause read-performance problems.",
        citations: [3],
        status: "unsupported",
        reason: "Source 3 discusses Redis caching, not index performance.",
      },
    ],
  };

  assert.equal(evaluateVerificationResult(result), true);
}

// Test 3: A claim is uncertain
{
  const result = {
    isValid: false,
    claims: [
      {
        claim: "Indexes improve every query.",
        citations: [1],
        status: "uncertain",
        reason: "The source does not establish this universal claim.",
      },
    ],
  };

  assert.equal(evaluateVerificationResult(result), true);
}

// Test 4: Invalid status should fail
{
  const result = {
    isValid: true,
    claims: [
      {
        claim: "Indexes consume disk storage.",
        citations: [1],
        status: "maybe",
        reason: "Invalid status.",
      },
    ],
  };

  assert.throws(() => evaluateVerificationResult(result));
}

console.log("All citation-verification contract tests passed!");
