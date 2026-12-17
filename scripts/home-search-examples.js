"use strict";

/* Alterna sugestões sem alterar o que a pessoa digita na busca. */
(function initializeSearchExamples() {
  const input = document.getElementById("homeComplaintQuery");
  if (!input) return;
  const prefix = document.querySelector(".home-search-example-prefix");

  const examples = [
    "preciso de mais clientes",
    "preciso divulgar minha empresa",
    "preciso contratar pessoal qualificado",
    "preciso organizar o fluxo de caixa",
    "preciso encontrar novos fornecedores",
    "preciso controlar melhor o estoque",
    "preciso melhorar meu processo de vendas",
    "preciso de empresas para meu serviço",
  ];
  const interval = 3500;
  const fadeDuration = 180;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let timer = null;
  let fadeTimer = null;

  function stop() {
    window.clearInterval(timer);
    window.clearTimeout(fadeTimer);
    timer = null;
    fadeTimer = null;
    input.classList.remove("example-fading");
  }

  function update() {
    if (input.value) return;
    current = (current + 1) % examples.length;
    const next = examples[current];

    if (reducedMotion.matches) {
      input.placeholder = next;
      return;
    }

    /* A sugestão suaviza a cor sem desaparecer. O prefixo permanece fixo. */
    input.classList.add("example-fading");
    fadeTimer = window.setTimeout(() => {
      input.placeholder = next;
      input.classList.remove("example-fading");
      fadeTimer = null;
    }, fadeDuration);
  }

  /* A sugestão continua mudando com o campo vazio, mesmo após um clique. */
  function refresh() {
    stop();
    if (prefix) prefix.hidden = Boolean(input.value);
    if (document.hidden || input.value) return;
    timer = window.setInterval(update, interval);
  }

  input.placeholder = examples[current];
  input.addEventListener("input", refresh);
  input.addEventListener("blur", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  refresh();
})();
