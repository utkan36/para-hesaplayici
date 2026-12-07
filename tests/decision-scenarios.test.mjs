import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { calculateDebtRefinance } from "../lib/debt-refinance.ts";
import { comparePurchaseDecision } from "../lib/purchase-decision.ts";
import { calculateSalaryPurchasingPower } from "../lib/salary-purchasing-power.ts";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures/decision-scenarios-v1.json", import.meta.url), "utf8"));

const run = {
  refinance: ({ input }) => calculateDebtRefinance(input),
  salary: ({ input, cpi }) => calculateSalaryPurchasingPower(input.oldSalary, input.currentSalary, cpi.start.indexValue, cpi.target.indexValue),
  purchase: ({ input }) => comparePurchaseDecision(input),
};

for (const [tool, calculate] of Object.entries(run)) {
  for (const fixture of fixtures[tool]) {
    test(`decision scenario v${fixtures.version}: ${tool}/${fixture.id}`, () => {
      if (fixture.error) {
        assert.throws(() => calculate(fixture), { message: fixture.error });
        return;
      }

      const result = calculate(fixture);
      for (const [field, expected] of Object.entries(fixture.expected)) {
        const actual = result[field];
        if (typeof expected === "number" && !Number.isInteger(expected)) {
          assert.equal(Number(actual.toFixed(2)), expected, field);
        } else if (field.endsWith("Percent")) {
          assert.equal(Number(actual.toFixed(2)), expected, field);
        } else {
          assert.equal(actual, expected, field);
        }
      }
    });
  }
}
