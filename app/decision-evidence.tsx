import type { ReactNode } from "react";

type EvidenceProps = {
  source: ReactNode;
  method: string;
  assumptions: string;
  period?: string;
  accessedAt?: string;
  inputType?: "user" | "shared";
};

const accessTime = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export default function DecisionEvidence({ source, method, assumptions, period, accessedAt, inputType }: EvidenceProps) {
  return (
    <details className="decision-evidence">
      <summary>Kanıt Defteri · Veri ve hesaplama yöntemi</summary>
      <dl>
        <div><dt>Kaynak</dt><dd>{source}</dd></div>
        {period && <div><dt>{inputType === "user" ? "Senaryo dönemi" : "Veri dönemi"}</dt><dd>{period}</dd></div>}
        {accessedAt && <div><dt>Veriye erişim (TSİ)</dt><dd><time dateTime={accessedAt}>{accessTime.format(new Date(accessedAt))}</time></dd></div>}
        {inputType && <div><dt>Veri türü</dt><dd>{inputType === "user" ? "Kullanıcı girdileri ve varsayımları" : "Paylaşılan değerler"}</dd></div>}
        <div><dt>Hesaplama</dt><dd>{method}</dd></div>
        <div><dt>Varsayımlar</dt><dd>{assumptions}</dd></div>
      </dl>
    </details>
  );
}
