export const pilotIdPattern = /^[a-z0-9][a-z0-9-]{2,63}$/;

export const pilotToolLabels = {
  refinance: "Borç yapılandırma",
  salary: "Maaş alım gücü",
  deposit: "Mevduat getirisi",
} as const;

export type PilotLicense = {
  origin: string;
  tool: keyof typeof pilotToolLabels;
  brand: string;
  color: string;
  monthlyQuota: number;
  startsAt?: string;
  expiresAt: string;
};

export function isPilotActive(license: PilotLicense, now: Date) {
  const time = now.getTime();
  return (license.startsAt === undefined || Date.parse(license.startsAt) <= time) && time < Date.parse(license.expiresAt);
}

export function normalizePilotOrigin(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value.replace(/\/$/, "") && !url.hostname.includes("*")
      ? url.origin
      : null;
  } catch {
    return null;
  }
}

export function readPilotLicense(config: string | undefined, id: string, now: Date | null = new Date()): PilotLicense | null {
  if (!config || !pilotIdPattern.test(id)) return null;

  try {
    const licenses = JSON.parse(config);
    if (!licenses || typeof licenses !== "object" || !Object.hasOwn(licenses, id)) return null;
    const license = licenses[id] as PilotLicense;
    const expiry = Date.parse(license.expiresAt);
    const start = license.startsAt === undefined ? undefined : Date.parse(license.startsAt);
    if (typeof license.origin !== "string" || normalizePilotOrigin(license.origin) !== license.origin
      || !Object.hasOwn(pilotToolLabels, license.tool) || typeof license.brand !== "string" || !license.brand.trim()
      || license.brand.length > 32 || !/^#[a-f0-9]{6}$/i.test(license.color)
      || !Number.isSafeInteger(license.monthlyQuota) || license.monthlyQuota < 1
      || !Number.isFinite(expiry) || (start !== undefined && (!Number.isFinite(start) || start >= expiry))
      || (now !== null && !isPilotActive(license, now))) return null;
    return license;
  } catch {
    return null;
  }
}

export function canOpenPilot(headers: Headers, allowedOrigin: string) {
  if (headers.get("sec-fetch-dest") !== "iframe") return false;
  try {
    return new URL(headers.get("referer") ?? "").origin === allowedOrigin;
  } catch {
    return false;
  }
}

const widgetUrl = "https://para-hesaplayici.utkanyilmaz.chatgpt.site/widget";

export function pilotEmbedCode(id: string, tool: PilotLicense["tool"]) {
  if (!pilotIdPattern.test(id) && id !== "LISANS_KIMLIGI") throw new Error("Geçersiz lisans kimliği.");
  return `<iframe src="${widgetUrl}?license=${id}" referrerpolicy="strict-origin" title="${pilotToolLabels[tool]}" width="100%" height="760" loading="lazy" style="border:0;border-radius:18px"></iframe>`;
}

export function createPilotSetup(id: string, details: Omit<PilotLicense, "startsAt" | "expiresAt">, startDay: string) {
  if (!pilotIdPattern.test(id)) throw new Error("Lisans kimliği 3–64 karakter olmalı. Küçük harf, rakam ve kısa çizgi kullan.");
  const origin = normalizePilotOrigin(details.origin);
  if (!origin) throw new Error("Kurulum adresini https://ornek.com biçiminde, sayfa yolu olmadan gir.");
  const start = new Date(`${startDay}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDay) || !Number.isFinite(start.getTime())
    || start.toISOString().slice(0, 10) !== startDay) throw new Error("Geçerli bir başlangıç tarihi gir.");
  const expiresAt = new Date(start.getTime() + 30 * 86_400_000).toISOString();
  const config = JSON.stringify({
    [id]: { ...details, brand: details.brand.trim(), origin, startsAt: start.toISOString(), expiresAt },
  }, null, 2);
  if (!readPilotLicense(config, id, null)) throw new Error("Araç, marka, renk ve kota alanlarını kontrol et.");
  return { config, iframe: pilotEmbedCode(id, details.tool), expiresAt };
}
