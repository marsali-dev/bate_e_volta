"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const cache = require("../scripts/contracts/draft-cache.js");

test("rascunhos ficam separados por conversa, perfil e versão", () => {
  const items = new Map();
  globalThis.localStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };

  const data = { clientName: "Empresa A", clientCnpj: "11.222.333/0001-81" };
  assert.equal(cache.write("caso-1", "publicador", 0, null, data, false), true);
  assert.deepEqual(cache.read("caso-1", "publicador", 0).data, data);
  assert.equal(cache.read("caso-2", "publicador", 0), null);
  assert.equal(cache.read("caso-1", "proponente", 0), null);
  assert.equal(cache.read("caso-1", "publicador", 1, "novo"), null);
  cache.clear("caso-1", "publicador");
  assert.equal(cache.read("caso-1", "publicador", 0), null);
});
