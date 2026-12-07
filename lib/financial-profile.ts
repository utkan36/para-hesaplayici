export const financialProfileKey = "para-finansal-fotograf-v1";

export const profileFields = [
  ["income", "Aylık net gelir"],
  ["expenses", "Aylık zorunlu gider (borç hariç)"],
  ["debt", "Aylık borç ödemesi"],
  ["reserve", "Acil durum fonu"],
] as const;

export type Profile = Record<typeof profileFields[number][0], number>;

function validAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1e12;
}

export function readProfiles(raw: string | null): Record<string, Profile> {
  try {
    const rows: unknown = JSON.parse(raw ?? "{}");
    if (!rows || typeof rows !== "object" || Array.isArray(rows)) return {};
    const profiles: Record<string, Profile> = {};
    for (const [month, row] of Object.entries(rows)) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !row) continue;
      const { income, expenses, debt, reserve } = row as Partial<Profile>;
      if (!validAmount(income) || !validAmount(expenses) || !validAmount(debt) || !validAmount(reserve)) continue;
      profiles[month] = { income, expenses, debt, reserve };
    }
    return profiles;
  } catch {
    return {};
  }
}

export function summarizeProfile(profile: Profile) {
  const outflow = profile.expenses + profile.debt;
  return {
    remaining: profile.income - outflow,
    debtRatio: profile.income > 0 ? profile.debt / profile.income * 100 : null,
    reserveMonths: outflow > 0 ? profile.reserve / outflow : null,
  };
}

export function latestProfile(rows: Record<string, Profile>, month: string) {
  const key = Object.keys(rows).filter((key) => key <= month).sort().at(-1);
  return key ? rows[key] : undefined;
}

export const reserveGoalKey = "para-finansal-fotograf-fon-hedefi-v1";

export function readReserveGoal(raw: string | null): number | null {
  if (!raw || !/^\d{1,2}$/.test(raw)) return null;
  const months = Number(raw);
  return months >= 1 && months <= 60 ? months : null;
}

export function reserveGoalProgress(profile: Profile, months: number) {
  const target = (profile.expenses + profile.debt) * months;
  return target > 0 ? { target, remaining: Math.max(0, target - profile.reserve), ratio: Math.min(1, profile.reserve / target) } : null;
}

type ProfileBackup = { profiles: Record<string, Profile>; goal: number | null };
const backupKind = "para-hesaplayici-finansal-fotograf";
export const profileBackupMaxBytes = 1_000_000;

export function createProfileBackup(backup: ProfileBackup) {
  return JSON.stringify({ kind: backupKind, version: 1, ...backup }, null, 2);
}

export function parseProfileBackup(raw: string): ProfileBackup | null {
  try {
    const data = JSON.parse(raw);
    if (data?.kind !== backupKind || data.version !== 1
      || !data.profiles || typeof data.profiles !== "object" || Array.isArray(data.profiles)) return null;
    const profiles = readProfiles(JSON.stringify(data.profiles));
    if (Object.keys(profiles).length !== Object.keys(data.profiles).length) return null;
    const goal = data.goal === null ? null
      : typeof data.goal === "number" ? readReserveGoal(String(data.goal)) : null;
    if (goal === null && data.goal !== null) return null;
    return { profiles, goal };
  } catch {
    return null;
  }
}

export function mergeProfileBackup(current: ProfileBackup, imported: ProfileBackup) {
  const profiles = { ...imported.profiles, ...current.profiles };
  const added = Object.keys(profiles).length - Object.keys(current.profiles).length;
  const goal = current.goal ?? imported.goal;
  return { profiles, goal, added, goalAdded: current.goal === null && goal !== null };
}
