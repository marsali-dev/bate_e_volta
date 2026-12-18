"use strict";

/* Atalho opcional do perfil. O cadastro e o bate-papo continuam independentes. */
(function () {
  function initialize() {
    const account = window.BateVoltaAccount?.current();
    if (account) {
      try { window.CompanyProfiles.ensure(account); }
      catch { /* A conta continua acessível se o armazenamento estiver cheio. */ }
    }
    const header = document.querySelector(".site-header");
    if (!header || header.querySelector("[data-profile-shortcut]")) return;
    const link = document.createElement("a");
    link.className = "header-chat-link header-profile-link";
    link.dataset.profileShortcut = "";
    link.href = account ? window.ProfileLinks.url(account.name, account.cnpj)
      : new URL("pages/acesso.html?modo=entrar", window.ProfileLinks.site).href;
    link.title = account ? "Perfil da empresa" : "Entrar para acessar o perfil";
    link.setAttribute("aria-label", link.title);
    if (location.pathname.endsWith("perfil-empresa.html")) link.setAttribute("aria-current", "page");
    // Silhueta simples, reconhecível como atalho de perfil.
    link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="8" r="4"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/>' +
      '</svg>';
    const chat = header.querySelector("[data-header-chat]");
    if (chat) chat.after(link);
    else header.querySelector(".header-actions")?.prepend(link);
  }
  document.addEventListener("DOMContentLoaded", initialize);
})();
