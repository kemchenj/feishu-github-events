import test from "node:test";
import assert from "node:assert/strict";
import { getActionInputs, getInput } from "../src/config.ts";

test("reads action inputs from GitHub-style env names", () => {
  const inputs = getActionInputs({
    "INPUT_WEBHOOK": " https://example.com/webhook ",
    "INPUT_SECRET": " secret ",
    "INPUT_SHOW-REPOSITORY": "true"
  });

  assert.equal(inputs.webhook, "https://example.com/webhook");
  assert.equal(inputs.secret, "secret");
  assert.equal(inputs.repositoryDisplay.showRepository, true);
});

test("accepts underscore fallback for hyphenated input names", () => {
  assert.equal(
    getInput({ INPUT_SHOW_REPOSITORY: "false" }, "show-repository"),
    "false"
  );
});

test("requires webhook input", () => {
  assert.throws(() => getActionInputs({}), /Missing required input: webhook/);
});

test("rejects invalid show-repository boolean input", () => {
  assert.throws(
    () =>
      getActionInputs({
        INPUT_WEBHOOK: "https://example.com",
        "INPUT_SHOW-REPOSITORY": "sometimes"
      }),
    /show-repository must be a boolean/
  );
});
