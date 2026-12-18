"use strict";

/* Regras das avaliações bilaterais. Cada conclusão pertence a uma proposta. */
(function (root) {
  const proposals = root.ProposalStore ||
    (typeof module !== "undefined" ? require("../proposals.js") : null);

  function selectedOffer(publication, offerId) {
    return proposals.list(publication).find(offer => offer.id === offerId);
  }

  function makeReview(publication, offer, role, input, now) {
    if (!["publicador", "proponente"].includes(role)) throw new Error("Perfil inválido.");
    if (input.rating === "" || input.rating == null) throw new Error("Selecione uma nota de 0 a 5.");
    const rating = Number(input.rating);
    if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
      throw new Error("Selecione uma nota de 0 a 5.");
    }
    return {
      rating,
      comment: String(input.comment || "").trim().slice(0, 2000),
      reviewer: role === "publicador" ? publication.company : offer.supplier,
      recipient: role === "publicador" ? offer.supplier : publication.company,
      createdAt: now,
    };
  }

  function complete(publication, offerId, input, now = new Date().toISOString()) {
    const offer = selectedOffer(publication, offerId);
    if (!offer || publication.status === "resolved") throw new Error("Proposta indisponível.");
    const accepted = proposals.list(publication).filter(item => item.accepted);
    if (accepted.length && !offer.accepted) throw new Error("Selecione uma proposta aceita.");
    const startedAt = input.startedAt || null;
    if (startedAt && (!Number.isFinite(Date.parse(startedAt)) || Date.parse(startedAt) > Date.parse(now))) {
      throw new Error("Informe uma data de início válida, até hoje.");
    }
    return {
      offerId,
      startedAt,
      completedAt: now,
      reviews: { publicador: makeReview(publication, offer, "publicador", input, now) },
    };
  }

  function addReview(publication, role, input, now = new Date().toISOString()) {
    const completion = publication.completion;
    const offer = completion && selectedOffer(publication, completion.offerId);
    if (publication.status !== "resolved" || !offer) throw new Error("Serviço ainda não concluído.");
    if (completion.reviews?.[role]) throw new Error("Esta empresa já avaliou o serviço.");
    return makeReview(publication, offer, role, input, now);
  }

  // Serviços antigos com uma única executora identificável também podem ser avaliados.
  function restoreLegacy(publication) {
    if (publication.status !== "resolved" || publication.completion) return publication;
    const offers = proposals.list(publication);
    const accepted = offers.filter(offer => offer.accepted);
    const offer = accepted.length === 1 ? accepted[0] : offers.length === 1 ? offers[0] : null;
    if (!offer) return publication;
    return { ...publication, completion: { offerId: offer.id, completedAt: null, reviews: {} } };
  }

  function entries(publications) {
    return publications.flatMap(publication => {
      const completion = publication.completion;
      if (publication.status !== "resolved" || !completion) return [];
      const offer = selectedOffer(publication, completion.offerId);
      if (!offer) return [];
      return ["publicador", "proponente"].filter(role => completion.reviews?.[role])
        .map(role => ({ ...completion.reviews[role], role, publicationId: publication.id,
          title: publication.title }));
    });
  }

  /* CNPJs diferentes nunca são tratados como a mesma empresa pelo nome. */
  function sameCompany(account, name, cnpj) {
    if (!account?.name || !name) return false;
    const accountId = String(account.cnpj || "").replace(/\D/g, "");
    const companyId = String(cnpj || "").replace(/\D/g, "");
    if (accountId.length === 14 && companyId.length === 14) return accountId === companyId;
    return String(name).trim().toLocaleLowerCase("pt-BR") ===
      String(account.name).trim().toLocaleLowerCase("pt-BR");
  }

  /* A conclusão já exige a nota de quem publicou. A pendência restante é da executora. */
  function pending(publications, role, account = null) {
    if (role !== "proponente" || !account) return [];
    return publications.filter(publication => {
      const completion = publication.completion;
      const offer = completion && selectedOffer(publication, completion.offerId);
      if (publication.status !== "resolved" || !offer || !completion.completedAt ||
        !Number.isFinite(Date.parse(completion.completedAt)) || completion.reviews?.[role]) return false;
      return sameCompany(account, offer.supplier, offer.cnpj);
    });
  }

  function ranking(publications) {
    const groups = new Map();
    entries(publications).forEach(review => {
      const key = String(review.recipient).trim().toLocaleLowerCase("pt-BR");
      const group = groups.get(key) || { name: review.recipient, total: 0, count: 0 };
      group.total += review.rating;
      group.count++;
      groups.set(key, group);
    });
    return [...groups.values()].map(group => ({ ...group, average: group.total / group.count }))
      .sort((a, b) => b.average - a.average || b.count - a.count || a.name.localeCompare(b.name, "pt-BR"));
  }

  const api = { selectedOffer, complete, addReview, restoreLegacy, entries, pending, ranking, sameCompany };
  root.ServiceReviews = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
