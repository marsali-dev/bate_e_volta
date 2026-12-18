"use strict";

/* Verifica os limites entre empresas e os indicadores da central. */
const test = require("node:test");
const assert = require("node:assert/strict");
require("../scripts/proposals.js");
require("../scripts/profiles/core.js");
require("../scripts/profiles/recommendations.js");
const center = require("../scripts/company-center/data.js");

const account = { name: "Empresa A", cnpj: "11111111111111" };
const publications = [
  {
    id: "a", company: "Empresa A", cnpj: account.cnpj, status: "progress",
    category: "Logística", offers: [
      { id: "b", supplier: "Empresa B", cnpj: "22222222222222", accepted: true },
    ],
  },
  {
    id: "c", company: "Empresa C", cnpj: "33333333333333", status: "progress",
    category: "Logística", offers: [
      { id: "a", supplier: "Empresa A", cnpj: account.cnpj },
    ],
  },
  {
    id: "x", company: "Empresa X", cnpj: "99999999999999", status: "progress",
    category: "Financeiro", offers: [
      { id: "y", supplier: "Empresa Y", cnpj: "88888888888888" },
    ],
  },
];

function build(overrides = {}) {
  return center.build({
    account, publications, profile: { ...account, sectors: ["Logística"] },
    contracts: {}, chats: {}, payments: {},
    createPayment: () => ({ service: "executing" }),
    summarize: () => ({
      pending: 10000, paidByClient: 1000, refundedToClient: 0,
      plannedNet: 9500, released: 500,
    }),
    ...overrides,
  });
}

test("CNPJ divergente nunca corresponde pelo nome", () => {
  assert.equal(center.sameCompany(account, "Empresa A", "22222222222222"), false);
  assert.equal(center.sameCompany(account, "Empresa A"), true);
});

test("separa publicações, propostas e mensagens por papel", () => {
  const data = build({
    chats: {
      "a--b": { messages: [
        { senderRole: "proponente", readBy: ["proponente"] },
        { senderRole: "system" }, { senderRole: "publicador" },
      ] },
      "c--a": { messages: [{ senderRole: "publicador", readBy: [] }] },
      "x--y": { messages: [{ senderRole: "publicador" }] },
    },
  });
  assert.deepEqual(data.own.map(item => item.id), ["a"]);
  assert.deepEqual(data.sent.map(item => item.id), ["c--a"]);
  assert.equal(data.received, 1);
  assert.equal(data.unread, 2);
  assert.deepEqual(data.opportunities, []);
});

test("minutas privadas e assinaturas respeitam o papel", () => {
  const data = build({ contracts: {
    "a--b": { status: "draft", authorRole: "proponente" },
    "c--a": { status: "pending", signatures: { publicador: {} } },
    "x--y": { status: "closed" },
  } });
  assert.deepEqual(data.contracts.map(item => item.id), ["c--a"]);
  assert.equal(data.pendingSignatures, 1);
});

test("financeiro usa apenas contratos relacionados e a versão atual", () => {
  const contract = {
    status: "closed", instanceId: "i", revision: 2, feePolicy: "supplier-deducted",
  };
  const data = build({
    contracts: { "a--b": contract, "c--a": contract, "x--y": contract },
    payments: { "a--b:i:2": { state: { service: "completed" } } },
  });
  assert.equal(center.paymentKey("a--b", contract), "a--b:i:2");
  assert.equal(data.executing, 1);
  assert.equal(data.payable, 10000);
  assert.equal(data.receivable, 9000);
  assert.equal(data.paid, 1000);
  assert.equal(data.released, 500);
});

test("sem sessão não há dados privados", () => {
  const data = build({ account: null });
  assert.deepEqual(data.own, []);
  assert.deepEqual(data.contracts, []);
  assert.equal(data.unread, 0);
});
