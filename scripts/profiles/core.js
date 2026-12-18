"use strict";

/* Identificação e métricas puras. Não acessa o navegador nem o armazenamento. */
(function (root) {
  function normalize(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .trim().toLocaleLowerCase("pt-BR").replace(/\s+/g, " ");
  }

  function identity(name, cnpj) {
    const digits = String(cnpj || "").replace(/\D/g, "");
    return digits.length === 14 ? "cnpj:" + digits : "nome:" + normalize(name);
  }

  function matches(person, name, cnpj) {
    if (!person || !name) return false;
    const a = String(person.cnpj || "").replace(/\D/g, "");
    const b = String(cnpj || "").replace(/\D/g, "");
    if (a.length === 14 && b.length === 14) return a === b;
    return normalize(person.name) === normalize(name);
  }

  /* Zero é uma nota válida. Ausência de notas não equivale a zero. */
  function reputation(reviews) {
    const valid = reviews.filter(review => Number.isInteger(review.rating)
      && review.rating >= 0 && review.rating <= 5);
    const distribution = Array(6).fill(0);
    valid.forEach(review => distribution[review.rating]++);
    const count = valid.length;
    const average = count ? valid.reduce((sum, review) => sum + review.rating, 0) / count : null;
    return { count, average, distribution };
  }

  function elapsedDays(start, end) {
    if (!start || !end) return null;
    const difference = Date.parse(end) - Date.parse(start);
    return Number.isFinite(difference) && difference >= 0
      ? Math.round(difference / 86400000 * 10) / 10 : null;
  }

  /* O prazo informado é opcional e sempre expresso em dias inteiros. */
  function estimatedDays(value) {
    if (value === "" || value == null) return null;
    const days = Number(value);
    return Number.isInteger(days) && days >= 1 && days <= 365 ? days : null;
  }

  const api = { normalize, identity, matches, reputation, elapsedDays, estimatedDays };
  root.ProfileCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
