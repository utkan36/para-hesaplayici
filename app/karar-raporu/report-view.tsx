"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SaveScenarioButton from "../save-scenario-button";
import { decisionReportPath, decisionReportSummaryPath, readDecisionReport, readDecisionReportSummary, type DecisionReport, type DecisionReportSummary } from "../../lib/decision-report";
import ReportShare from "./report-share";
import { trackAnalyticsEvent } from "../analytics";

const money = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
const months = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export default function DecisionReportView() {
  const [report, setReport] = useState<DecisionReport | DecisionReportSummary | null | undefined>();

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash;
      setReport(readDecisionReport(hash) ?? readDecisionReportSummary(hash));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (!report) {
    return <main className="decision-report"><h1>Karar Raporu</h1><p>{report === undefined ? "Rapor açılıyor…" : "Bu rapor bağlantısı eksik veya geçersiz."}</p><Link href="/">Hesaplayıcıya dön</Link></main>;
  }

  if (!("scenarios" in report)) {
    return (
      <main className="decision-report">
        <header><p>Para Hesaplayıcı · Tutarları gizli karar özeti</p><h1>{report.title}</h1><p>{report.summary}</p></header>
        <section><h2>Hesaplama kapsamı</h2><p>{report.basis}</p><h2>Kaynak</h2><p>{report.source}</p></section>
        <div className="decision-report-actions"><ReportShare key={decisionReportSummaryPath(report)} report={report} /></div>
      </main>
    );
  }

  return (
    <main className="decision-report">
      <header><p>Para Hesaplayıcı · Karar Raporu</p><h1>{report.title}</h1><p>{report.summary}</p></header>
      <section>
        <h2>Karşılaştırma</h2>
        <p>{report.basis}</p>
        <div className="decision-report-scenarios">
          {report.scenarios.map((scenario, index) => (
            <article key={index}><h3>{scenario.title}</h3><strong>{money.format(scenario.amount)}</strong><p>{scenario.detail}</p></article>
          ))}
        </div>
        <p>Fark <strong>{money.format(report.difference)}</strong>{report.expenseMonths !== undefined && <> · Yaklaşık <strong>{months.format(report.expenseMonths)} aylık</strong> temel gider</>}</p>
      </section>
      <section><h2>Kaynak ve varsayımlar</h2><p>{report.source}</p><p>{report.assumptions}</p></section>
      <section><h2>Sonraki adım</h2><p>{report.nextStep}</p></section>
      <p>Bağlantıdaki rapor, oluşturulduğu andaki hesaplama özetidir.</p>
      <div className="decision-report-actions">
        <button type="button" onClick={() => { trackAnalyticsEvent("scenario_report_printed", report.tool, "decision_report", "report"); window.print(); }}>Yazdır veya PDF kaydet</button>
        <SaveScenarioButton surface="report" key={`save-${decisionReportPath(report)}`} scenario={{
          tool: report.tool,
          title: report.title,
          summary: report.summary,
          metrics: [
            ...report.scenarios.map((scenario) => ({ label: scenario.title, value: money.format(scenario.amount) })),
            { label: "Fark", value: money.format(report.difference) },
          ],
          href: decisionReportPath(report),
        }} />
        <Link href="/karar-defteri">Karar Defteri’ni aç</Link>
        <ReportShare key={`share-${decisionReportPath(report)}`} report={report} />
      </div>
    </main>
  );
}
