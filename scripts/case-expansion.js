/* Expansão dos cartões de problemas e propostas em todas as listas. */
(() => {
  let scheduled = false;

  // A medição considera o texto cortado e propostas além da área visível.
  function needsExpansion(card) {
    const parts = card.querySelectorAll(
      ".case-main, .case-response, .case-main h3, .case-description, .case-response p, " +
      ".company-name, .response-company strong"
    );
    return [...parts].some((part) => part.scrollHeight > part.clientHeight + 1 ||
      part.scrollWidth > part.clientWidth + 1);
  }

  // Controles cortados só recebem foco depois que o cartão é aberto.
  function updateClippedControls(card, expanded) {
    card.querySelectorAll(".case-main button, .case-main a, .case-response button, .case-response a")
      .forEach((control) => {
        const area = control.closest(".case-main, .case-response");
        const bounds = area.getBoundingClientRect();
        const rect = control.getBoundingClientRect();
        const clipped = !expanded && (rect.bottom > bounds.bottom || rect.top < bounds.top);
        if (clipped && !control.hasAttribute("data-case-tabindex")) {
          control.dataset.caseTabindex = control.getAttribute("tabindex") ?? "";
          control.setAttribute("tabindex", "-1");
        }
        else if (!clipped && control.hasAttribute("data-case-tabindex")) {
          const previous = control.dataset.caseTabindex;
          if (previous) control.setAttribute("tabindex", previous);
          else control.removeAttribute("tabindex");
          delete control.dataset.caseTabindex;
        }
      });
  }

  // Cada descrição longa oferece um atalho junto ao próprio texto.
  function prepareTextButtons(card) {
    card.querySelectorAll(".case-description, .proposal-row p, .case-resolution p")
      .forEach((text) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "case-text-expand";
        button.textContent = "Ler mais";
        button.hidden = true;
        button.addEventListener("click", () => {
          card.querySelector(".case-expand-button").click();
          if (card.classList.contains("is-expanded")) {
            button.hidden = false;
            button.textContent = "Voltar";
          }
        });
        text.after(button);
        button._previewText = text;
      });
  }

  function refreshCards() {
    scheduled = false;
    document.querySelectorAll(".case-card[data-case-compact]").forEach((card) => {
      const button = card.querySelector(".case-expand-button");
      if (!button || card.classList.contains("is-expanded") || !card.clientHeight) return;
      card.querySelectorAll(".case-text-expand").forEach((link) => {
        const text = link._previewText;
        link.hidden = text.scrollHeight <= text.clientHeight + 1;
        link.textContent = "Ler mais";
      });
      button.hidden = !needsExpansion(card);
      updateClippedControls(card, false);
    });
  }

  function scheduleRefresh() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(refreshCards);
  }

  function prepareCard(card) {
    if (card.hasAttribute("data-case-compact")) return;
    card.setAttribute("data-case-compact", "");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "case-expand-button";
    button.textContent = "Ler mais";
    button.setAttribute("aria-expanded", "false");
    button.hidden = true;
    button.addEventListener("click", () => {
      const expanded = card.classList.toggle("is-expanded");
      card.querySelectorAll(".case-text-expand").forEach((link) => {
        link.hidden = true;
        link.textContent = "Ler mais";
      });
      button.textContent = expanded ? "Voltar" : "Ler mais";
      button.setAttribute("aria-expanded", String(expanded));
      updateClippedControls(card, expanded);
      if (!expanded) {
        card.querySelectorAll(".case-review-details[open]").forEach((details) => { details.open = false; });
        scheduleRefresh();
        if (card.getBoundingClientRect().top < 0) {
          card.scrollIntoView({ block: "start", behavior: "instant" });
        }
      }
    });
    card.append(button);
    prepareTextButtons(card);
  }

  function findCards(root) {
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    if (root.matches?.(".case-card")) prepareCard(root);
    root.querySelectorAll(".case-card").forEach(prepareCard);
    scheduleRefresh();
  }

  // As listas são recriadas ao filtrar, publicar ou aceitar uma proposta.
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE &&
          (node.matches(".case-card") || node.querySelector(".case-card"))) {
          findCards(node);
        }
      });
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("toggle", (event) => {
    const details = event.target;
    if (!details.matches?.(".case-review-details[open]")) return;
    const card = details.closest(".case-card");
    if (card && !card.classList.contains("is-expanded")) {
      card.querySelector(".case-expand-button")?.click();
    }
  }, true);
  window.addEventListener("resize", scheduleRefresh);
  document.addEventListener("batevolta:chat-view-opened", scheduleRefresh);
  findCards(document);
})();
