import assert from "node:assert/strict";
import test from "node:test";
import { createPilotSetup, readPilotLicense } from "../lib/widget-pilot.ts";

const details = { origin: "https://partner.example/", tool: "salary", brand: " Örnek Marka ", color: "#176b4d", monthlyQuota: 1000 };

test("generates a matching license and embed with a 30-day UTC window", () => {
  const id = "partner-pilot";
  const { config, iframe, expiresAt } = createPilotSetup(id, details, "2027-01-23");
  assert.equal(expiresAt, "2027-02-22T00:00:00.000Z");
  assert.deepEqual(JSON.parse(config)[id], {
    ...details, origin: "https://partner.example", brand: "Örnek Marka",
    startsAt: "2027-01-23T00:00:00.000Z", expiresAt,
  });
  assert.equal(readPilotLicense(config, id, new Date("2027-01-22T23:59:59Z")), null);
  assert.equal(readPilotLicense(config, id, new Date("2027-01-23T00:00:00Z")).monthlyQuota, 1000);
  assert.equal(readPilotLicense(config, id, new Date(expiresAt)), null);
  assert.match(iframe, /\?license=partner-pilot"/);
  assert.match(iframe, /referrerpolicy="strict-origin"/);
  assert.match(iframe, /title="Maaş alım gücü"/);
  assert.doesNotMatch(iframe, /partner\.example|Örnek Marka/);
});

test("rejects invalid origins, dates, IDs and quotas before generating a setup", () => {
  assert.throws(() => createPilotSetup("partner-pilot", { ...details, origin: "https://partner.example/path" }, "2027-01-23"), /Kurulum adresi/);
  assert.throws(() => createPilotSetup("partner-pilot", details, "2027-02-29"), /başlangıç tarihi/);
  assert.throws(() => createPilotSetup("pilot<", details, "2027-01-23"), /Lisans kimliği/);
  assert.throws(() => createPilotSetup("partner-pilot", { ...details, monthlyQuota: 1.5 }, "2027-01-23"), /kota alanlarını/);
});
