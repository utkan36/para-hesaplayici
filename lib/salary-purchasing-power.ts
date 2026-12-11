export type SalaryPurchasingPowerResult = {
  requiredSalary: number;
  monthlyDifference: number;
  annualDifference: number;
  inflationPercent: number;
  nominalRaisePercent: number;
  realChangePercent: number;
  currentSalaryInOldMoney: number;
  outcome: "gained" | "lost" | "preserved";
};

export function calculateSalaryPurchasingPower(oldSalary: number, currentSalary: number, oldIndex: number, currentIndex: number): SalaryPurchasingPowerResult {
  if (!Number.isFinite(oldSalary) || oldSalary <= 0) throw new Error("Eski maaş sıfırdan büyük olmalı.");
  if (!Number.isFinite(currentSalary) || currentSalary <= 0) throw new Error("Bugünkü maaş sıfırdan büyük olmalı.");
  if (!Number.isFinite(oldIndex) || !Number.isFinite(currentIndex) || oldIndex <= 0 || currentIndex <= 0) throw new Error("TÜFE endeksleri karşılaştırılamadı.");
  const inflationMultiplier = currentIndex / oldIndex;
  const requiredSalary = oldSalary * inflationMultiplier;
  const monthlyDifference = currentSalary - requiredSalary;
  const epsilon = Math.max(0.01, requiredSalary * 0.000001);
  return {
    requiredSalary,
    monthlyDifference,
    annualDifference: monthlyDifference * 12,
    inflationPercent: (inflationMultiplier - 1) * 100,
    nominalRaisePercent: (currentSalary / oldSalary - 1) * 100,
    realChangePercent: (currentSalary / requiredSalary - 1) * 100,
    currentSalaryInOldMoney: currentSalary / inflationMultiplier,
    outcome: monthlyDifference > epsilon ? "gained" : monthlyDifference < -epsilon ? "lost" : "preserved",
  };
}

export const firstSalaryPeriod = "2005-02";
export const defaultSalaryPeriod = "2022-01";

export function isSalaryPeriod(period: string, lastPeriod: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(period) && period >= firstSalaryPeriod && period <= lastPeriod;
}

export function salaryMonthsForYear(year: string, lastPeriod: string) {
  return Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"))
    .filter((month) => isSalaryPeriod(`${year}-${month}`, lastPeriod));
}

export function requireSalaryStartPeriod(selectedPeriod: string, actualPeriod: string) {
  if (selectedPeriod !== actualPeriod) {
    throw new Error(`${selectedPeriod} dönemi için TÜFE verisi bulunamadı. ${actualPeriod} veya verisi yayımlanmış başka bir ay seçebilirsin.`);
  }
}
