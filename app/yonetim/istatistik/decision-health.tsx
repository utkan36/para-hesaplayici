"use client";

import { useRef, useState } from "react";
import { decisionStages, decisionTools, type DecisionAnalyticsRow } from "../../../lib/decision-analytics";
import type { DataHealthRow } from "../../../lib/data-health";

type Counts = Record<string, number>;
const statusLabels = { current: "Güncel", stale: "Gecikmiş veri", unavailable: "Veri alınamadı" };
const format = new Intl.NumberFormat("tr-TR");
const percent = new Intl.NumberFormat("tr-TR", { style: "percent", maximumFractionDigits: 1 });

function formatEventRatio(events: number, total: number) {
  return total > 0 ? percent.format(events / total) : "—";
}
const steps = [
  ["calculation_started", "Başlatılan hesap"],
  ["calculation_completed", "Alınan sonuç"],
  ["calculation_failed", "Hesaplama hatası"],
  ["scenario_saved", "Senaryo kaydı"],
  ["decision_completed", "Tamamlanmış kararlar"],
  ["decision_result_ready", "Raporlanabilir karar sonuçları"],
  ["decision_result_reported", "Raporu açılan karar sonuçları"],
  ["decision_report_opened", "Rapor açma tıklamaları"],
  ["decision_report_copied", "Rapor bağlantısı kopyalama"],
  ["scenario_report_printed", "Yazdırma isteği"],
] as const;

const deviceLabels = { mobile: "Dar ekran", desktop: "Geniş ekran" } as const;
const breakdownColumns = [
  [decisionStages.calculation_started, "calculation_started", "calculator"],
  [decisionStages.decision_result_ready, "decision_result_ready", "calculator"],
  [decisionStages.decision_result_reported, "decision_result_reported", "calculator"],
  ["Araçtan kayıt", "scenario_saved", "calculator"],
  ["Rapordan kayıt", "scenario_saved", "report"],
  [decisionStages.decision_completed, "decision_completed", "calculator"],
  [decisionStages.scenario_report_printed, "scenario_report_printed", "report"],
] as const;

export default function DecisionHealth({ counts, devices }: { counts: Counts; devices: DecisionAnalyticsRow[] }) {
  const deviceTable = useRef<HTMLTableElement>(null);
  const [health, setHealth] = useState<{ checkedAt: string; rows: DataHealthRow[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  function exportDeviceStats() {
    const table = deviceTable.current;
    if (!table) return;

    const lines = Array.from(table.rows, (row) =>
      Array.from(row.cells, (cell) => `"${(cell.textContent ?? "").replaceAll('"', '""')}"`).join(","),
    );
    const file = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `karar-araclari-son-30-gun-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function refresh() {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch("/api/admin/data-health", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setHealth(await response.json());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="stats-panel">
        <div><span>Son 30 gün</span><h2>Hesaplama ve karar adımları</h2></div>
        <p>Raporlanabilir sonuçlar borç yapılandırma, maaş alım gücü ve büyük harcama hesaplarını kapsar. Aynı sonuç için ilk rapor açma tıklaması dönüşüm sayılır. Diğer tıklamalar toplam rapor açma sayısına eklenir.</p>
        <p>Tamamlanmış karar, yeni bir sonuçtan rapor açıldığında, sonuç kaydedildiğinde veya ilgili hesaplayıcıya geçildiğinde ilk işlem üzerinden sayılır. Bu ölçüm yeni sürümle başlar.</p>
        <div className="stats-event-list">
          {steps.map(([key, label]) => (
            <div key={key}><span>{label}</span><strong>{format.format(counts[key] ?? 0)}</strong></div>
          ))}
        </div>
      </section>
      <section className="stats-panel">
        <div className="stats-panel-heading">
          <div><span>Son 30 gün</span><h2>Ekran boyutuna göre karar adımları</h2></div>
          {devices.length > 0 && <button className="stats-export-button" type="button" onClick={exportDeviceStats}>CSV indir</button>}
        </div>
        <p>Dar ekran, olay anında 720 px ve altıdır. Tablo, ölçümün başladığı tarihten itibaren olay sayılarını gösterir. Bir rapor bağlantısını alan kişi de rapordan kayıt veya yazdırma başlatabilir.</p>
        <p>Sonuç oranı, sonuç sayısının başlatılan hesaplara oranıdır. İlk rapor ve tamamlanan karar oranları sonuç sayısına göre hesaplanır. Oranlar, aynı araç ve ekran boyutundaki toplam olay sayılarına dayanır. Tekil kullanıcı veya oturum bazında eşleme yapılmaz. Payda sıfırsa çizgi gösterilir.</p>
        {devices.length > 0 ? (
          <div className="stats-table"><table ref={deviceTable}>
            <thead><tr>
              <th scope="col">Araç</th><th scope="col">Ekran</th>
              {breakdownColumns.map(([label]) => <th key={label} scope="col">{label}</th>)}
              <th scope="col">Sonuç oranı</th>
              <th scope="col">İlk rapor oranı</th>
              <th scope="col">Tamamlanan karar oranı</th>
            </tr></thead>
            <tbody>
              {Object.entries(decisionTools).flatMap(([tool, label]) =>
                Object.entries(deviceLabels).map(([device, deviceLabel]) => {
                  const rows = devices.filter((row) => row.tool === tool && row.device === device);
                  const count = (eventType: DecisionAnalyticsRow["event_type"], surface: DecisionAnalyticsRow["surface"] = "calculator") =>
                    rows.find((row) => row.event_type === eventType && row.surface === surface)?.total ?? 0;
                  const results = count("decision_result_ready");

                  return (
                    <tr key={`${tool}-${device}`}>
                      <th scope="row">{label}</th><td>{deviceLabel}</td>
                      {breakdownColumns.map(([column, eventType, surface]) => (
                        <td key={column}>{format.format(count(eventType, surface))}</td>
                      ))}
                      <td>{formatEventRatio(results, count("calculation_started"))}</td>
                      <td>{formatEventRatio(count("decision_result_reported"), results)}</td>
                      <td>{formatEventRatio(count("decision_completed"), results)}</td>
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table></div>
        ) : <p>Bu dönemde ekran boyutu kaydedilen karar etkinliği yok.</p>}
      </section>
      <section className="stats-panel">
        <div className="stats-panel-heading">
          <div><span>Kaynak denetimi</span><h2>Veri sağlığı</h2></div>
          <button type="button" className="stats-export-button" disabled={loading} onClick={() => void refresh()}>{loading ? "Kontrol ediliyor…" : "Kaynakları kontrol et"}</button>
        </div>
        {error && <p role="alert">Yeni kontrol tamamlanamadı. Tekrar deneyebilirsin.</p>}
        {health ? (
          <>
            <p>Son kontrol {new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(health.checkedAt))}</p>
            <div className="stats-table"><table>
              <thead><tr><th>Gösterge</th><th>Durum</th><th>Son veri</th><th>Kaynak</th></tr></thead>
              <tbody>{health.rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{statusLabels[row.status]}</td><td>{row.period ?? "—"}</td><td>{row.source ?? "—"}</td></tr>)}</tbody>
            </table></div>
          </>
        ) : <p>Kontrol, hesaplayıcıların kullandığı veri uç noktalarından örnek veri alır.</p>}
      </section>
    </>
  );
}
