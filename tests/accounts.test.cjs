/* Testes do cadastro local, sem depender do navegador. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const { webcrypto } = require("node:crypto");

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function createStore() {
  const context = {
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
    crypto: webcrypto,
    TextEncoder
  };
  const script = fs.readFileSync(path.join(__dirname, "../scripts/accounts/store.js"), "utf8");
  vm.runInNewContext(script, context);
  return { api: context.BateVoltaAccount, storage: context.localStorage };
}

test("formata o CNPJ sem perder números", () => {
  const { api } = createStore();
  assert.equal(api.formatCnpj("12345678000190"), "12.345.678/0001-90");
});

test("abre e encerra a sessão beta sem cadastrar uma conta", () => {
  const { api, storage } = createStore();
  const demo = api.startDemo();
  assert.equal(demo.demo, true);
  assert.equal(api.current().name, "Empresa de teste");
  assert.equal(storage.getItem("bate-volta-accounts-v1"), null);
  api.logout();
  assert.equal(api.current(), null);
});

test("cadastra, encerra e recupera a conta sem salvar a senha em texto", async () => {
  const { api, storage } = createStore();
  const details = {
    name: "Empresa Exemplo",
    cnpj: "12.345.678/0001-90",
    email: "teste@empresa.com",
    password: "senha-segura"
  };
  await api.register(details);
  assert.equal(api.current().name, details.name);
  assert.ok(!storage.getItem("bate-volta-accounts-v1").includes(details.password));
  await assert.rejects(api.register(details), /Já existe/);
  api.logout();
  assert.equal(api.current(), null);
  await assert.rejects(api.login(details.email, "senha-errada"), /incorretos/);
  await api.login(details.email, details.password);
  assert.equal(api.current().cnpj, "12345678000190");
});
