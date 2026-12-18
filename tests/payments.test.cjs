"use strict";

/* Testes sem navegador para as regras financeiras da beta. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = {};
context.window = context;
vm.createContext(context);
for (const file of [
  "config.js",
  "calculations.js",
  "tariffs.js",
  "plans.js",
  "calculation-summary.js",
  "payment-status.js",
  "payment-history.js",
  "simulation.js",
]) {
  const source = fs.readFileSync(path.join(__dirname, "../scripts/payments", file), "utf8");
  vm.runInContext(source, context, { filename: file });
}

const plans = context.PaymentPlans;
const simulation = context.PaymentSimulation;
const summary = context.PaymentSummary;
const tariffs = context.PaymentTariffs;
const deadline = "2027-02-28";

function contract(plan) {
  return {
    feeBps: context.PaymentConfig.commissionBps,
    data: {
      valueCents: 2000000,
      deadline,
      terms: { paymentPlan: {
        ...plans.defaults(), method: "legacy", methodFeeBps: 0, methodFeeFixedCents: 0, ...plan,
      } },
    },
  };
}

test("tabela de tarifas da beta e parcelas do cartão", () => {
  for (const [method, count, bps, fixed] of [
    ["pix", 1, 50, 0], ["boleto", 1, 0, 200], ["debit", 1, 150, 0],
    ["credit", 1, 350, 0], ["credit", 3, 450, 0], ["credit", 12, 900, 0],
  ]) {
    const quote = tariffs.quote(method, count);
    assert.equal(quote.methodFeeBps, bps);
    assert.equal(quote.methodFeeFixedCents, fixed);
    const state = simulation.create(contract(quote));
    const totals = summary.summarize(state);
    assert.equal(totals.plannedMethod, Math.round(2000000 * bps / 10000) + fixed);
    assert.equal(totals.plannedNet, 2000000 - 100000 - totals.plannedMethod);
  }
  assert.throws(() => tariffs.quote("credit", 13));
});

test("boleto cobra por etapa e cartão não multiplica a tarifa pelas parcelas", () => {
  const milestones = [
    { label: "Etapa 1", date: "2027-02-01", percent: 25 },
    { label: "Etapa 2", date: "2027-02-28", percent: 75 },
  ];
  for (const method of ["boleto", "credit"]) {
    const state = simulation.create(contract({
      ...tariffs.quote(method, method === "credit" ? 3 : 1),
      mode: "stages", milestones, methodFeePayer: "client",
    }));
    const totals = summary.summarize(state);
    const expected = method === "boleto" ? 400 : 90000;
    assert.equal(totals.plannedMethod, expected);
    assert.equal(totals.clientTotal, 2000000 + expected);
    assert.equal(totals.plannedNet, 1900000);
    let paid = simulation.apply(state, "start");
    for (const id of [1, 2]) {
      paid = simulation.apply(paid, "stage", { id });
      paid = simulation.apply(paid, "pay", { id });
    }
    assert.equal(summary.summarize(paid).paidByClient, totals.clientTotal);
    assert.equal(summary.summarize(paid).pending, 0);
  }
});

test("contratos antigos preservam a tarifa registrada", () => {
  const old = { ...plans.defaults(), methodFeeBps: 123, methodFeePayer: "supplier" };
  delete old.method;
  delete old.cardInstallments;
  delete old.methodFeeFixedCents;
  const normalized = plans.normalize(old);
  assert.equal(normalized.method, "legacy");
  assert.equal(normalized.methodFeeBps, 123);
});

test("R$ 20.000 e comissão de 5% são calculados em centavos", () => {
  const state = simulation.create(contract({ mode: "delivery" }));
  const totals = summary.summarize(state);
  assert.equal(totals.plannedCommission, 100000);
  assert.equal(totals.plannedNet, 1900000);
  assert.equal(totals.balance, 0);
  assert.throws(() => simulation.apply(state, "pay", { id: 1 }));
  let next = simulation.apply(state, "start");
  next = simulation.apply(next, "deliver");
  next = simulation.apply(next, "approve");
  next = simulation.apply(next, "pay", { id: 1 });
  assert.equal(summary.summarize(next).released, 0);
  next = simulation.apply(next, "release", { id: 1 });
  assert.equal(summary.summarize(next).released, 1900000);
  assert.equal(simulation.apply(next, "complete").service, "completed");
});

test("entrada de 30% e saldo na entrega preservam os valores", () => {
  const state = simulation.create(contract({ mode: "entry", entryPercent: 30 }));
  assert.equal(state.items[0].amount, 600000);
  assert.equal(state.items[1].amount, 1400000);
  assert.throws(() => simulation.apply(state, "start"));
  const paid = simulation.apply(state, "pay", { id: 1 });
  assert.equal(paid.service, "ready");
  assert.equal(summary.summarize(paid).commission, 30000);
});

test("quatro etapas, revisão e atraso", () => {
  const milestones = [1, 2, 3, 4].map((number) => ({
    label: "Etapa " + number,
    date: "2027-02-2" + number,
    percent: 25,
  }));
  let state = simulation.create(contract({ mode: "stages", milestones }));
  assert.equal(state.items.length, 4);
  state = simulation.apply(state, "delay", { id: 1 });
  assert.equal(context.PaymentStatus.label(state, state.items[0]), "Pagamento atrasado");
  state = simulation.apply(state, "start");
  for (let id = 1; id <= 4; id++) {
    state = simulation.apply(state, "stage", { id });
    state = simulation.apply(state, "pay", { id });
  }
  state = simulation.apply(state, "deliver");
  state = simulation.apply(state, "revision");
  assert.equal(state.service, "executing");
  assert.equal(summary.summarize(state).commission, 100000);
});

test("percentuais por etapa usam o total e preservam centavos", () => {
  const milestones = [
    { label: "Entrada", date: "2027-02-01", percent: 25 },
    { label: "Entrega", date: "2027-02-20", percent: 35.5 },
    { label: "Aceite", date: "2027-02-28", percent: 39.5 },
  ];
  const rows = plans.schedule({ ...plans.defaults(), mode: "stages", milestones }, 2000000, deadline);
  assert.deepEqual(Array.from(rows, (row) => row.amount), [500000, 710000, 790000]);
  assert.equal(Array.from(plans.stageAmounts(101, [33.33, 33.33, 33.34]))
    .reduce((sum, amount) => sum + amount, 0), 101);
});

test("contestação, cancelamento e devolução parcial após repasse", () => {
  let state = simulation.create(contract({ mode: "advance" }));
  state = simulation.apply(state, "pay", { id: 1 });
  state = simulation.apply(state, "release", { id: 1 });
  state = simulation.apply(state, "dispute", { reason: "Teste" });
  assert.throws(() => simulation.apply(state, "start"));
  state = simulation.apply(state, "resolve");
  state = simulation.apply(state, "cancel");
  state = simulation.apply(state, "refund", { id: 1, amount: 500000 });
  const totals = summary.summarize(state);
  assert.equal(totals.balance, 1500000);
  assert.equal(totals.commission, 75000);
  assert.equal(totals.released, 1425000);
  assert.equal(totals.pending, 0);
  assert.throws(() => simulation.apply(state, "refund", { id: 1, amount: 1500001 }));
  assert.throws(() => simulation.apply(state, "pay", { id: 1 }));
});

test("parcelas, recorrência, prazo e tarifa opcional", () => {
  for (const mode of ["installments", "monthly", "commercial"]) {
    const state = simulation.create(contract({
      mode, count: 3, firstDate: "2027-01-31", termDays: 60,
      methodFeeBps: 200, methodFeePayer: "client",
    }));
    assert.equal(state.items.reduce((sum, row) => sum + row.amount, 0), 2000000);
    assert.equal(summary.summarize(state).plannedMethod, 40000);
    assert.equal(summary.summarize(state).plannedNet, 1900000);
    if (mode !== "commercial") assert.equal(state.items[1].date, "2027-02-28");
  }
});

test("arredondamento preserva centavos e não cria líquido negativo", () => {
  const state = simulation.create({
    feeBps: 500,
    data: {
      valueCents: 23,
      deadline,
      terms: {
        paymentPlan: {
          ...plans.defaults(), mode: "installments", count: 5,
          method: "legacy", methodFeeBps: 9500, methodFeePayer: "supplier",
        },
      },
    },
  });
  const rows = state.items.map((_, index) => summary.paymentBreakdown(state, index));
  assert.equal(rows.reduce((sum, row) => sum + row.net, 0), 0);
  assert.ok(rows.every((row) => row.net >= 0));
  assert.equal(rows.reduce((sum, row) => sum + row.commission, 0), 1);
  assert.equal(rows.reduce((sum, row) => sum + row.method, 0), 22);
  state.items = [{ ...state.items[0], amount: 10 }];
  const totals = summary.summarize(state);
  assert.equal(totals.plannedNet, 0);
  assert.equal(totals.plannedMethod, 9);
});
