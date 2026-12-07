export type DecisionSurface = "calculator" | "report";
export type DecisionDevice = "mobile" | "desktop";

export const decisionTools = {
  refinance: "Borç yapılandırma",
  salary: "Maaş alım gücü",
  purchase: "Harcama kararı",
} as const;

export const decisionStages = {
  calculation_started: "Başlatılan hesap",
  decision_result_ready: "Sonuç",
  decision_result_reported: "İlk rapor açma",
  scenario_saved: "Kayıt",
  decision_completed: "Tamamlanan karar",
  scenario_report_printed: "Yazdırma / PDF isteği",
} as const;

export type DecisionAnalyticsRow = {
  tool: keyof typeof decisionTools;
  surface: DecisionSurface;
  device: DecisionDevice;
  event_type: keyof typeof decisionStages;
  total: number;
};

export function decisionAnalyticsDimensions(eventType: string, category: string, device: unknown, surface: unknown) {
  if (!Object.hasOwn(decisionStages, eventType) || (device !== "mobile" && device !== "desktop")) return null;

  const tool = category === "debt_refinance" ? "refinance" : category === "purchase_decision" ? "purchase" : category;
  if (!Object.hasOwn(decisionTools, tool)) return null;

  const reportEvent = eventType === "scenario_saved" || eventType === "scenario_report_printed";
  if ((surface === "report" && reportEvent) || (surface === "calculator" && eventType !== "scenario_report_printed")) {
    return { tool, surface, device };
  }

  return null;
}
