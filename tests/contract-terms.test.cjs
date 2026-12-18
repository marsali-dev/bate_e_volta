"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const terms = require("../scripts/contracts/terms-options.js");

test("cláusulas opcionais só entram quando selecionadas", () => {
  assert.deepEqual(terms.clauses(), []);
  const clauses = terms.clauses({
    confidentiality: true,
    intellectualProperty: "license",
    ipDetails: "Uso interno por 12 meses.",
    forum: "Campinas, SP",
  });
  assert.equal(clauses.length, 3);
  assert.ok(clauses.some((clause) => clause.includes("Uso interno por 12 meses.")));
  assert.ok(clauses.some((clause) => clause.includes("Campinas, SP")));
});

test("direitos sem detalhes sinalizam o que precisa ser preenchido", () => {
  assert.match(terms.clauses({ intellectualProperty: "transfer" })[0], /\[Definir/);
});
