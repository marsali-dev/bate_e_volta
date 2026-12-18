"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const reviews = require("../scripts/reviews/store.js");

function publication() {
  return { id: "p1", company: "Empresa A", mine: true, title: "Estoque", status: "progress",
    offers: [{ id: "o1", supplier: "Empresa B", accepted: true },
      { id: "o2", supplier: "Empresa C", accepted: false }] };
}

test("conclusão exige nota de 0 a 5 e proposta aceita", () => {
  const record = publication();
  for (const rating of ["", null, -1, 6, 2.5]) {
    assert.throws(() => reviews.complete(record, "o1", { rating }));
  }
  assert.throws(() => reviews.complete(record, "o2", { rating: 5 }));
  assert.equal(reviews.complete(record, "o1", { rating: 0 }).reviews.publicador.rating, 0);
});

test("avaliações são independentes, geram pendência e alimentam ranking", () => {
  const record = publication();
  record.completion = reviews.complete(record, "o1", { rating: 5, comment: "Ótimo prazo" });
  record.status = "resolved";
  const provider = { name: "Empresa B" };
  assert.equal(reviews.pending([record], "proponente", provider).length, 1);
  assert.equal(reviews.pending([record], "publicador", { name: "Empresa A" }).length, 0);
  record.completion.reviews.proponente = reviews.addReview(record, "proponente", { rating: 2 });
  assert.equal(reviews.pending([record], "proponente", provider).length, 0);
  assert.throws(() => reviews.addReview(record, "proponente", { rating: 3 }));
  assert.deepEqual(reviews.ranking([record]).map(item => [item.name, item.average]),
    [["Empresa B", 5], ["Empresa A", 2]]);
});

test("pendências exigem conclusão registrada e pertencem só à executora selecionada", () => {
  const record = publication();
  const provider = { name: "Empresa B", cnpj: "12345678000190" };
  record.offers[0].cnpj = "12345678000190";
  record.completion = reviews.complete(record, "o1", { rating: 5 });
  assert.equal(reviews.pending([record], "proponente", provider).length, 0);
  record.status = "resolved";
  assert.equal(reviews.pending([record], "proponente", provider).length, 1);
  assert.equal(reviews.pending([record], "proponente", { name: "Empresa C" }).length, 0);
  assert.equal(reviews.pending([record], "proponente", { ...provider, cnpj: "99999999000199" }).length, 0);
  assert.equal(reviews.pending([record], "proponente").length, 0);
  record.completion.completedAt = null;
  assert.equal(reviews.pending([record], "proponente", provider).length, 0);
});

test("serviços antigos só recebem pendência quando a executora é identificável", () => {
  const record = { ...publication(), status: "resolved" };
  assert.equal(reviews.restoreLegacy(record).completion.offerId, "o1");
  record.offers.forEach(offer => { offer.accepted = false; });
  assert.equal(reviews.restoreLegacy(record).completion, undefined);
});
