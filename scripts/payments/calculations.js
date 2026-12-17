"use strict";

/* Cálculos monetários e calendário compartilhados pelo contrato e pelo painel. */
(function initializePaymentCalculations() {
  function percentage(cents, bps) {
    return ratio(cents, bps, 10000);
  }

  /* Arredondamento inteiro para evitar perda de precisão em valores grandes. */
  function ratio(value, numerator, denominator) {
    if (!denominator) return 0;
    const divisor = BigInt(denominator);
    return Number((BigInt(value) * BigInt(numerator) + divisor / 2n) / divisor);
  }

  function split(cents, weights) {
    let allocated = 0;
    let cumulative = 0;
    return weights.map((weight) => {
      cumulative += weight;
      const target = Math.round(cents * cumulative / 100);
      const part = target - allocated;
      allocated = target;
      return part;
    });
  }

  /* Divide parcelas iguais e distribui os centavos restantes. */
  function splitEqual(cents, count) {
    const base = Math.floor(cents / count);
    const remainder = cents % count;
    return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
  }

  function localDate(date = new Date()) {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  }

  function addDays(value, days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "";
    const date = new Date(value + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + days);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
  }

  function addMonths(value, months) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "";
    const [year, month, day] = value.split("-").map(Number);
    const target = new Date(Date.UTC(year, month - 1 + months, 1));
    const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0));
    target.setUTCDate(Math.min(day, last.getUTCDate()));
    return target.toISOString().slice(0, 10);
  }

  function money(cents) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(cents / 100);
  }

  function dateLabel(value) {
    return value ? value.split("-").reverse().join("/") : "A definir";
  }

  window.PaymentCalculations = {
    percentage, ratio, split, splitEqual, localDate, addDays, addMonths, money, dateLabel,
  };
})();
