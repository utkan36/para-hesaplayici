import assert from "node:assert/strict";
import test from "node:test";
import { decisionReportPath, decisionReportSummaryPath, readDecisionReport, readDecisionReportSummary } from "../lib/decision-report.ts";

const report = {
  tool: "purchase", title: "Büyük harcama", basis: "Bugünkü TL",
  scenarios: [{ title: "Satın al", amount: 5000, detail: "İkinci el" }, { title: "Parayı ayır", amount: 6000, detail: "Birikim" }],
  difference: 1000, expenseMonths: 0.5, summary: "Parayı ayırmak daha yüksek değer bırakıyor.",
  source: "Kullanıcı girdisi", assumptions: "Peşin alım", nextStep: "Varsayımları değiştir.",
};

test("restores Turkish report content from the fragment without query parameters", () => {
  const url = new URL(decisionReportPath(report), "https://example.com");
  assert.equal(url.search, "");
  assert.deepEqual(readDecisionReport(url.hash), report);
});

test("rejects broken or incomplete report fragments", () => {
  assert.equal(readDecisionReport("#v1=%zz"), null);
  assert.equal(readDecisionReport(new URL(decisionReportPath({ ...report, scenarios: [] }), "https://example.com").hash), null);
});

test("accepts salary purchasing-power reports", () => {
  const salary = { ...report, tool: "salary", title: "Maaş alım gücü" };
  assert.deepEqual(readDecisionReport(new URL(decisionReportPath(salary), "https://example.com").hash), salary);
});

test("keeps the full report URL when a purchase report is backed up", async () => {
  const { createScenariosBackup, parseScenariosBackup } = await import("../lib/saved-scenarios.ts");
  const href = decisionReportPath({ ...report, assumptions: "Türkçe varsayım ".repeat(20) });
  assert.ok(href.length > 500);
  const backup = createScenariosBackup([{
    id: "purchase-1", createdAt: "2026-11-12T00:00:00Z", tool: "purchase",
    title: "Karar raporu", summary: report.summary,
    metrics: [{ label: "Fark", value: "1.000 TL" }], href,
  }]);
  assert.equal(parseScenariosBackup(backup)[0].href, href);
  assert.equal(readDecisionReport(new URL(href, "https://example.com").hash).tool, "purchase");
});

test("summary links omit amounts, metrics and free text containing private figures", () => {
  const privateReport = {
    ...report,
    assumptions: "Peşin fiyat ₺9.876.",
    nextStep: "Alternatif sonuç ₺8.765.",
  };
  const url = new URL(decisionReportSummaryPath(privateReport), "https://example.com");
  const payload = JSON.parse(decodeURIComponent(url.hash.slice(4)));
  const expected = {
    tool: report.tool, title: report.title, basis: report.basis, summary: report.summary, source: report.source,
  };
  assert.deepEqual(payload, expected);
  assert.deepEqual(readDecisionReportSummary(url.hash), expected);
  assert.equal(readDecisionReport(url.hash), null);
});

test("summary parsing rejects invalid links and discards unexpected fields", () => {
  assert.equal(readDecisionReportSummary("#v2=%zz"), null);
  assert.equal(readDecisionReportSummary("#v2=%7B%7D"), null);
  const hash = "#v2=" + encodeURIComponent(JSON.stringify(report));
  assert.equal("scenarios" in readDecisionReportSummary(hash), false);
});
