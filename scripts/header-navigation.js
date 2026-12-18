"use strict";

/*
 * Navegação compartilhada do cabeçalho.
 * Os menus nativos continuam funcionando com teclado e sem JavaScript.
 */
(function initializeHeaderNavigation() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const menus = [...header.querySelectorAll(".nav-menu")];
  const chatLink = header.querySelector("[data-header-chat]");

  /* O atalho aponta sempre para a central, que verifica a sessão local. */
  if (!header.querySelector("[data-center-shortcut]")) {
    const center = document.createElement("a");
    center.className = "header-center-link";
    center.dataset.centerShortcut = "";
    center.title = "Central da Empresa";
    center.setAttribute("aria-label", "Central da Empresa");
    center.href = new URL("../pages/central-empresa.html", document.currentScript.src).href;
    center.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="3" y="3" width="8" height="8" rx="2"/>' +
      '<rect x="14" y="3" width="7" height="8" rx="2"/>' +
      '<rect x="3" y="14" width="8" height="7" rx="2"/>' +
      '<rect x="14" y="14" width="7" height="7" rx="2"/></svg>' +
      '<span>Central da Empresa</span>';
    if (document.body.dataset.page === "company-center") {
      center.setAttribute("aria-current", "page");
    }
    if (chatLink) chatLink.before(center);
    else header.querySelector(".header-actions")?.prepend(center);

    // O menu também mostra o nome quando o cabeçalho exibe apenas o ícone.
    const companyMenu = menus[1]?.querySelector(".nav-menu-panel");
    if (companyMenu) {
      const menuLink = document.createElement("a");
      menuLink.href = center.href;
      menuLink.textContent = "Central da Empresa";
      companyMenu.prepend(menuLink);
    }
  }

  function closeMenus(except = null) {
    menus.forEach((menu) => {
      if (menu !== except) menu.open = false;
    });
  }

  /* Abrir um menu fecha o anterior imediatamente, inclusive pelo teclado. */
  menus.forEach((menu) => {
    const summary = menu.querySelector("summary");
    summary?.addEventListener("click", () => {
      if (!menu.open) closeMenus(menu);
    });
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".nav-menu")) closeMenus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const openMenu = menus.find((menu) => menu.open);
    if (!openMenu) return;
    closeMenus();
    openMenu.querySelector("summary")?.focus();
  });

  header.querySelector(".mobile-nav-toggle")?.addEventListener("click", () => {
    if (header.querySelector(".main-nav")?.classList.contains("open")) closeMenus();
  });

  /* O atalho mantém o perfil usado na conversa ou o último perfil escolhido. */
  function updateChatLink() {
    if (!chatLink) return;
    const requested = new URLSearchParams(location.search).get("perfil");
    let saved = "";
    try {
      saved = sessionStorage.getItem("bate-volta-profile") || "";
    }
    catch {
      // Sem armazenamento, o atalho abre o perfil publicador.
    }
    const role = [requested, saved].find((value) =>
      value === "publicador" || value === "proponente",
    ) || "publicador";
    const url = new URL(chatLink.href, location.href);
    url.searchParams.set("perfil", role);
    chatLink.href = url.href;
    if (document.body.dataset.page === "chat") {
      chatLink.setAttribute("aria-current", "page");
    }
  }

  updateChatLink();
  chatLink?.addEventListener("click", updateChatLink);
  window.addEventListener("pageshow", updateChatLink);
})();
