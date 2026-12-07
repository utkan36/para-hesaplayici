import assert from "node:assert/strict";
import test from "node:test";
import { isSalaryPeriod, salaryMonthsForYear } from "../lib/salary-purchasing-power.ts";

test("only offers valid months for the first and last supported salary years", () => {
  assert.deepEqual(salaryMonthsForYear("2005", "2026-04"), ["02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]);
  assert.deepEqual(salaryMonthsForYear("2026", "2026-04"), ["01", "02", "03", "04"]);
  assert.deepEqual(salaryMonthsForYear("2027", "2026-04"), []);
  assert.equal(isSalaryPeriod("2026-4", "2026-04"), false);
  assert.equal(isSalaryPeriod("2026-13", "2026-04"), false);
});
