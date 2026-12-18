"use strict";

/* Regras de perfil, privacidade e escala da beta local. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const { webcrypto } = require("node:crypto");
const core = require("../scripts/profiles/core.js");
globalThis.ProposalStore = require("../scripts/proposals.js");
const insights = require("../scripts/profiles/insights.js");
const recommendations = require("../scripts/profiles/recommendations.js");
const compare = require("../scripts/profiles/compare.js");

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key) };
}

function accountContext() {
  const context = { localStorage: storage(), sessionStorage: storage(), crypto: webcrypto, TextEncoder };
  for (const file of ["profiles/core.js", "profiles/store.js", "accounts/store.js"]) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../scripts", file), "utf8"), context);
  }
  return context;
}

function publication(index = 1) {
  return { id: "p" + index, company: "Contratante", cnpj: "11111111000111", category: "Tecnologia",
    title: "Integração de sistemas", description: "Problema privado", region: "São Paulo", status: "resolved",
    offers: [{ id: "o", supplier: "Prestadora", cnpj: "22222222000122", proposal: "Integração" }],
    completion: { offerId: "o", startedAt: "2026-01-01", completedAt: "2026-01-03", reviews: {
      publicador: { rating: 5, comment: "Bom" }, proponente: { rating: 0, comment: "Ajustar" },
    } } };
}

test("cadastro cria um perfil único e login não duplica", async () => {
  const context = accountContext();
  const account = await context.BateVoltaAccount.register({ name: "Teste", cnpj: "12345678000190",
    email: "teste@exemplo.com", password: "senha-segura" });
  const profiles = context.CompanyProfiles;
  assert.equal(Object.keys(profiles.read()).length, 1);
  profiles.save(account, { banner: "grade", description: "Descrição", sectors: ["Tecnologia"], opportunities: true });
  context.BateVoltaAccount.logout();
  await context.BateVoltaAccount.login("teste@exemplo.com", "senha-segura");
  assert.equal(Object.keys(profiles.read()).length, 1);
  assert.equal(profiles.get("cnpj:12345678000190").banner, "grade");
});

test("média considera zero, ausência e distribuição", () => {
  assert.equal(core.reputation([]).average, null);
  const result = core.reputation([...Array(9).fill({ rating: 5 }), { rating: 0 }, { rating: 8 }]);
  assert.equal(result.average, 4.5);
  assert.equal(result.count, 10);
  assert.deepEqual(result.distribution, [1, 0, 0, 0, 0, 9]);
});

test("prazo estimado é opcional, validado e salvo no perfil", async () => {
  assert.equal(core.estimatedDays(""), null);
  assert.equal(core.estimatedDays("12"), 12);
  assert.equal(core.estimatedDays("366"), null);
  assert.equal(core.estimatedDays("2.5"), null);
  const context = accountContext();
  const account = await context.BateVoltaAccount.register({ name: "Teste", cnpj: "12345678000190",
    email: "teste@exemplo.com", password: "senha-segura" });
  const saved = context.CompanyProfiles.save(account, { estimatedDays: "12" });
  assert.equal(saved.estimatedDays, 12);
  assert.throws(() => context.CompanyProfiles.save(account, { estimatedDays: "999" }));
});

test("somente conclusões contam e valores exigem autorização", () => {
  const record = publication();
  const index = insights.build([record, { ...publication(2), status: "progress" }], {},
    { "p1--o": { status: "closed", data: { valueCents: 200000, deadline: "2026-01-05" } } });
  const provider = index.find("Prestadora", "22222222000122");
  assert.equal(provider.services.length, 1);
  assert.equal(provider.averageDays, 2);
  assert.equal(provider.reputation.average, 5);
  assert.equal(index.find("Contratante", "11111111000111").reputation.average, 0);
  assert.deepEqual(insights.publicServices(provider, null), []);
  const hidden = insights.publicServices(provider, { disclosures: { "p1--o": { service: true } } });
  assert.equal(hidden[0].valueCents, null);
  assert.equal(hidden[0].days, null);
  assert.equal(hidden[0].deadline, null);
  assert.equal(hidden[0].customerId, undefined);
  const publicRows = insights.publicServices(provider, {
    disclosures: { "p1--o": { service: true, price: true } },
  });
  assert.equal(publicRows[0].valueCents, 200000);
  assert.equal(publicRows[0].days, null);
  const timeOnly = insights.publicServices(provider, {
    disclosures: { "p1--o": { service: true, time: true } },
  });
  assert.equal(timeOnly[0].days, 2);
  assert.equal(timeOnly[0].deadline, "2026-01-05");
  assert.equal(timeOnly[0].valueCents, null);
});

test("recomenda por área com filtros e sem repetir avisos", () => {
  const context = accountContext();
  const profiles = context.CompanyProfiles;
  assert.deepEqual(Array.from(profiles.unseen("a", ["p1"])), ["p1"]);
  assert.deepEqual(Array.from(profiles.unseen("a", ["p1"])), []);
  const items = [{ ...publication(), status: "open" }, { ...publication(2), status: "progress", region: "Recife" }];
  const profile = { name: "Outra", sectors: ["Tecnologia e sistemas"] };
  assert.equal(recommendations.recommend(items, profile, { region: "São Paulo" }).length, 1);
  assert.equal(recommendations.recommend(items, profile, { status: "resolved" }).length, 0);
});

test("comparação limita propostas e não expõe contrato a terceiros", () => {
  globalThis.CompanyProfiles = { get: () => null };
  const record = { ...publication(), status: "progress", offers: ["a", "b", "c", "d"].map(id =>
    ({ id, supplier: "Empresa " + id, valueCents: 10000, deadline: "2026-02-01" })) };
  const index = insights.build([record]);
  const contracts = { "p1--a": { data: { valueCents: 90000 } } };
  assert.equal(compare.rows(record, index, null, contracts).length, 3);
  delete record.offers[0].valueCents;
  assert.equal(compare.rows(record, index, null, contracts)[0].valueCents, null);
  assert.equal(compare.rows(record, index, { name: "Contratante", cnpj: "11111111000111" }, contracts)[0].valueCents, 90000);
});

test("indexa milhares de serviços sem consultas individuais ao armazenamento", () => {
  const records = Array.from({ length: 5000 }, (_, index) => publication(index));
  const start = performance.now();
  const result = insights.build(records);
  assert.equal(result.find("Prestadora", "22222222000122").services.length, 5000);
  console.log("Índice de 5.000 serviços: " + Math.round(performance.now() - start) + " ms");
});
