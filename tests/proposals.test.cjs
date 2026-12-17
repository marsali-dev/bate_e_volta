const test = require("node:test");
const assert = require("node:assert/strict");
const proposals = require("../scripts/proposals.js");

test("permite três empresas e impede CNPJ repetido", () => {
  const publication = { id: "publicacao", status: "open" };
  for (const cnpj of ["11111111000111", "22222222000122", "33333333000133"]) {
    assert.equal(proposals.add(publication, { supplier: cnpj, cnpj }), true);
  }
  assert.equal(publication.status, "progress");
  assert.equal(proposals.add(publication, { cnpj: "44444444000144" }), false);
  assert.equal(proposals.canAdd(publication, "11.111.111/0001-11"), false);
});

test("preserva conversas antigas e separa contratos e aceites", () => {
  const publication = {
    id: "antiga",
    status: "progress",
    offer: { supplier: "Empresa antiga", cnpj: "11111111000111" },
  };
  assert.equal(proposals.add(publication, { supplier: "Nova", cnpj: "22222222000122" }), true);
  const chats = proposals.conversations([publication]);
  assert.equal(chats[0].id, "antiga");
  assert.notEqual(chats[0].id, chats[1].id);
  assert.equal(proposals.toggleAccepted(publication, publication.offers[1].id), true);
  assert.equal(publication.offers[0].accepted, undefined);
  assert.equal(publication.offers[1].accepted, true);
  proposals.toggleAccepted(publication, publication.offers[1].id);
  assert.equal(publication.offers[1].accepted, false);
});

test("problemas resolvidos não recebem propostas", () => {
  assert.equal(proposals.add({ id: "fim", status: "resolved" }, { cnpj: "123" }), false);
});
