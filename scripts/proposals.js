"use strict";

/* Regras das propostas. O identificador de cada conversa também identifica seu contrato. */
(function (root) {
  const limit = 3;
  const legacyId = "legacy";

  // Mantém as conversas antigas acessíveis pelo identificador original.
  function list(publication) {
    if (Array.isArray(publication?.offers)) return publication.offers;
    return publication?.offer ? [{ ...publication.offer, id: legacyId }] : [];
  }

  function conversationId(publicationId, offerId) {
    return offerId === legacyId ? publicationId : publicationId + "--" + offerId;
  }

  // Cada proposta recebe uma conversa independente, inclusive na página de contratos.
  function conversations(publications) {
    return publications.flatMap((publication) =>
      list(publication).map((offer) => ({
        ...publication,
        id: conversationId(publication.id, offer.id),
        publicationId: publication.id,
        offer,
        offers: undefined,
      }))
    );
  }

  function canAdd(publication, cnpj) {
    const offers = list(publication);
    const normalized = String(cnpj || "").replace(/\D/g, "");
    return publication.status !== "resolved" &&
      offers.length < limit &&
      (!normalized || !offers.some((offer) =>
        String(offer.cnpj || "").replace(/\D/g, "") === normalized));
  }

  // Migra a oferta antiga sem trocar a chave de mensagens e contratos existentes.
  function add(publication, offer) {
    if (!canAdd(publication, offer.cnpj)) return false;
    publication.offers = [...list(publication), {
      ...offer,
      id: "offer-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9),
      accepted: false,
    }];
    delete publication.offer;
    publication.status = "progress";
    return true;
  }

  function toggleAccepted(publication, offerId) {
    const offers = list(publication);
    const offer = offers.find((item) => item.id === offerId);
    if (!offer || publication.status === "resolved") return false;
    offer.accepted = !offer.accepted;
    publication.offers = offers;
    delete publication.offer;
    return true;
  }

  const api = { limit, list, conversationId, conversations, canAdd, add, toggleAccepted };
  root.ProposalStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
