"use client";

import { useState, type FormEvent } from "react";
import { createPilotSetup, pilotToolLabels, type PilotLicense } from "../../../lib/widget-pilot";

export default function PilotSetup({ company, website, requestedTool }: {
  company: string;
  website: string | null;
  requestedTool: string;
}) {
  const [draft, setDraft] = useState<ReturnType<typeof createPilotSetup> | null>(null);
  const [status, setStatus] = useState("");

  function build(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    try {
      setDraft(createPilotSetup(String(fields.get("id")).trim(), {
        origin: String(fields.get("origin")).trim(),
        tool: String(fields.get("tool")) as PilotLicense["tool"],
        brand: String(fields.get("brand")),
        color: String(fields.get("color")),
        monthlyQuota: Number(fields.get("quota")),
      }, String(fields.get("start"))));
      setStatus("");
    } catch (error) {
      setDraft(null);
      setStatus(error instanceof Error ? error.message : "Kurulum taslağı hazırlanamadı.");
    }
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(`${label} kopyalandı.`);
    } catch {
      setStatus("Metni ilgili alandan seçip kopyalayabilirsin.");
    }
  }

  return (
    <details className="quote-draft">
      <summary>30 günlük pilot kurulumu hazırla</summary>
      <form className="pilot-proposal-form" onSubmit={build} onChange={() => { setDraft(null); setStatus(""); }}>
        <label>Lisans kimliği<input name="id" maxLength={64} placeholder="musteri-pilot" required /></label>
        <label>Onaylı kurulum alanı<input name="origin" type="url" defaultValue={website ?? ""} placeholder="https://ornek.com" required /></label>
        <label>Marka adı<input name="brand" defaultValue={company.slice(0, 32)} maxLength={32} required /></label>
        <label>Marka rengi<input name="color" type="color" defaultValue="#176b4d" required /></label>
        <label>Hesaplayıcı<select name="tool" defaultValue={Object.hasOwn(pilotToolLabels, requestedTool) ? requestedTool : "refinance"}>
          {Object.entries(pilotToolLabels).map(([tool, label]) => <option key={tool} value={tool}>{label}</option>)}
        </select></label>
        <label>Aylık açılış kotası<input name="quota" type="number" inputMode="numeric" min={1} step={1} required /></label>
        <label>Pilot başlangıcı (UTC)<input name="start" type="date" required /></label>
        <button type="submit">Kurulum taslağını oluştur</button>
      </form>
      {draft && <>
        <p>Lisans bitişi {draft.expiresAt.slice(0, 10)} 00.00 UTC. Bu kayıt mevcut WIDGET_PILOT_LICENSES nesnesine eklenince lisans tanımlanır. Her pilot için benzersiz kimlik kullan.</p>
        <label>Lisans ayarı (JSON)<textarea value={draft.config} rows={10} readOnly /></label>
        <button type="button" onClick={() => void copy(draft.config, "Lisans ayarı")}>Lisans ayarını kopyala</button>
        <label>Müşteriye verilecek iframe kodu<textarea value={draft.iframe} rows={4} readOnly /></label>
        <button type="button" onClick={() => void copy(draft.iframe, "Iframe kodu")}>Iframe kodunu kopyala</button>
      </>}
      <p role="status">{status}</p>
    </details>
  );
}
