import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeFindings, describeTiming, formatDuration } from "../src/ui.js";

describe("terminal summary", () => {
  it("formats durations", () => {
    assert.equal(formatDuration(0), "0s");
    assert.equal(formatDuration(30.4), "30s");
    assert.equal(formatDuration(100), "1m 40s");
    assert.equal(formatDuration(120), "2m");
    assert.equal(formatDuration(3725), "1h 2m 5s");
    assert.equal(formatDuration(-5), "0s");
    assert.equal(formatDuration(NaN), "0s");
  });

  it("counts findings by severity without details", () => {
    assert.equal(describeFindings({ P0: 0, P1: 0, P2: 0, P3: 0 }), "No defects survived verification.");
    assert.equal(describeFindings(undefined), "No defects survived verification.");
    assert.equal(describeFindings({ P0: 1, P1: 0, P2: 0, P3: 0 }), "1 defect found: 1 critical");
    assert.equal(
      describeFindings({ P0: 1, P1: 1, P2: 0, P3: 2 }),
      "4 defects found: 2 critical · 2 minor"
    );
    assert.equal(
      describeFindings({ P0: 0, P1: 0, P2: 0, P3: 0 }, 2),
      "No defects survived verification. (2 discarded)"
    );
    assert.equal(
      describeFindings({ P0: 0, P1: 0, P2: 1, P3: 0 }, 1),
      "1 defect found: 1 medium (1 discarded)"
    );
  });

  it("splits wall time into review and everything else", () => {
    assert.equal(
      describeTiming({ totalMs: 100_000, reviewMs: 90_000 }),
      "Completed in 1m 40s\n  AI review       1m 30s\n  Setup & GitHub  10s"
    );
    // A review longer than the total (clock skew) never yields negative setup.
    assert.match(describeTiming({ totalMs: 5_000, reviewMs: 9_000 }), /Setup & GitHub {2}0s/);
  });
});
