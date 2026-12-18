"use strict";

/* URLs e marcação compartilhadas pelos cartões, rankings e bate-papos. */
(function (root) {
  const site = new URL("../../", document.currentScript.src);

  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  function url(name, cnpj) {
    const target = new URL("pages/perfil-empresa.html", site);
    if (name) {
      target.searchParams.set("empresa", root.ProfileCore.identity(name, cnpj));
      target.searchParams.set("nome", name);
    }
    return target.href;
  }

  function link(name, cnpj, content = name, className = "profile-link") {
    if (!name) return escape(content);
    return '<a class="' + escape(className) + '" href="' + escape(url(name, cnpj)) +
      '" aria-label="Ver perfil de ' + escape(name) + '">' + escape(content) + '</a>';
  }

  function logo(name, cnpj, markup) {
    if (!name) return markup;
    return '<a class="profile-logo-link" href="' + escape(url(name, cnpj)) +
      '" aria-label="Ver perfil de ' + escape(name) + '">' + markup + '</a>';
  }

  root.ProfileLinks = { site: site.href, escape, url, link, logo };
})(globalThis);
