"use client";

import { useRef, useState } from "react";
import { decisionReportPath, decisionReportSummaryPath, type DecisionReport, type DecisionReportSummary } from "../../lib/decision-report";
import { trackAnalyticsEvent } from "../analytics";

export default function ReportShare({ report }: { report: DecisionReport | DecisionReportSummary }) {
  const fullReport = "scenarios" in report ? report : null;
  const [includeAmounts, setIncludeAmounts] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const selection = useRef(0);
  const summaryPath = decisionReportSummaryPath(report);
  const path = includeAmounts && fullReport ? decisionReportPath(fullReport) : summaryPath;
  const absoluteUrl = () => new URL(path, window.location.origin).href;

  async function copy() {
    const url = absoluteUrl();
    const selected = selection.current;
    try {
      await navigator.clipboard.writeText(url);
      trackAnalyticsEvent("decision_report_copied", report.tool, "decision_report");
      if (selection.current !== selected) return;
      setManualUrl("");
      setStatus("Bağlantı kopyalandı.");
    } catch {
      if (selection.current !== selected) return;
      setManualUrl(url);
      setStatus("Aşağıdaki bağlantıyı seçip kopyalayabilirsin.");
    }
  }

  async function share() {
    const url = absoluteUrl();
    try {
      await navigator.share({ title: report.title, url });
      trackAnalyticsEvent("share_started", report.tool, "decision_report");
      setStatus("");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus("Paylaşım menüsü açılamadı. Bağlantıyı kopyalayabilirsin.");
    }
  }

  return (
    <details className="decision-report-share" onToggle={(event) => {
      if (event.currentTarget.open) setCanShare(typeof navigator.share === "function");
    }}>
      <summary>Raporu paylaş</summary>
      {fullReport && (
        <label>
          <input type="checkbox" checked={includeAmounts} onChange={(event) => {
            selection.current += 1;
            setIncludeAmounts(event.target.checked);
            setStatus("");
            setManualUrl("");
          }} />
          Finansal tutarları ve hesap ayrıntılarını ekle
        </label>
      )}
      <p>{includeAmounts
        ? "Bağlantıyı alanlar bu rapordaki tutarları, varsayımları ve varsa temel gider karşılığını görebilir."
        : "Bağlantı başlığı, hesap dönemini veya kapsamını, karar özetini ve kaynağı paylaşır."}</p>
      <div className="decision-report-share-controls">
        <a href={path} target="_blank" rel="noopener noreferrer">Bağlantıyı önizle ↗</a>
        {canShare && <button type="button" onClick={() => void share()}>Paylaşım menüsünü aç</button>}
        <button type="button" onClick={() => void copy()}>Rapor bağlantısını kopyala</button>
      </div>
      {manualUrl && <input aria-label="Paylaşılacak rapor bağlantısı" value={manualUrl} readOnly onFocus={(event) => event.target.select()} />}
      <p role="status">{status}</p>
    </details>
  );
}
