"use strict";

/* A busca manual permanece disponível mesmo sem preferências cadastradas. */
(function () {
  function matches(filters = {}) {
    const account = window.BateVoltaAccount?.current();
    if (!account) return [];
    const profile = window.CompanyProfiles.get(window.ProfileCore.identity(account.name, account.cnpj));
    if (!profile?.opportunities) return [];
    return window.ProfileRecommendations.recommend(window.BateVoltaData?.getCases() || [], profile, filters);
  }

  function initialize() {
    const host = document.querySelector("[data-opportunities]");
    if (!host) return;
    const account = window.BateVoltaAccount?.current();
    const profile = account && window.CompanyProfiles.get(window.ProfileCore.identity(account.name, account.cnpj));
    const escape = window.ProfileLinks.escape;
    const form = host.querySelector("form");
    const list = host.querySelector("[data-opportunity-list]");
    const hint = host.querySelector("[data-opportunity-hint]");
    const settings = host.querySelector("[data-opportunity-settings]");
    settings.href = account ? window.ProfileLinks.url(account.name, account.cnpj) + "&editar=1"
      : new URL("pages/acesso.html?modo=entrar", window.ProfileLinks.site).href;
    if (!profile?.opportunities) {
      hint.textContent = "Configure interesses no perfil para receber sugestões. A busca manual continua disponível abaixo.";
      form.hidden = true;
      return;
    }
    hint.textContent = "Sugestões com base nos interesses da sua empresa.";
    const categories = [...new Set((window.BateVoltaData?.getCases() || []).map(item => item.category).filter(Boolean))];
    form.elements.category.innerHTML = '<option value="">Todas as categorias</option>' + categories
      .map(category => '<option value="' + escape(category) + '">' + escape(category) + '</option>').join("");

    function render() {
      const found = matches({ category: form.elements.category.value, region: form.elements.region.value,
        status: form.elements.status.value });
      list.innerHTML = found.length ? found.map(({ record, reason }) =>
        '<article class="profile-mini-card"><strong>' + escape(record.title) + '</strong><p>Compatível com ' +
        escape(reason) + ' · ' + escape(record.region || "Região não informada") + '</p>' +
        '<a href="' + escape(new URL("pages/buscar-solucoes.html?termo=" + encodeURIComponent(record.title),
          window.ProfileLinks.site).href) + '">Ver oportunidade →</a></article>').join("")
        : '<p>Nenhuma oportunidade compatível com estes filtros.</p>';
    }
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    render();
  }

  /* A primeira leitura cria a base; somente novidades geram aviso. */
  function notifyNew() {
    const account = window.BateVoltaAccount?.current();
    if (!account) return;
    const profile = window.CompanyProfiles.get(window.ProfileCore.identity(account.name, account.cnpj));
    if (!profile?.opportunities) return;
    const found = matches();
    const fresh = window.CompanyProfiles.unseen(account.id, found.map(item => item.record.id));
    const key = "bate-volta-opportunities-initialized-" + account.id;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, "1");
      return;
    }
    if (!fresh.length) return;
    const notice = document.createElement("aside");
    notice.className = "profile-notice";
    notice.setAttribute("role", "status");
    const link = document.createElement("a");
    link.href = new URL("pages/buscar-solucoes.html#oportunidades", window.ProfileLinks.site).href;
    link.textContent = fresh.length + " nova(s) oportunidade(s) para sua empresa";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Fechar";
    close.addEventListener("click", () => notice.remove());
    notice.append(link, close);
    document.body.append(notice);
    window.ChatAudio?.play("message");
  }

  document.addEventListener("DOMContentLoaded", () => { initialize(); notifyNew(); });
  window.addEventListener("storage", event => {
    if (event.key === "bate-volta-final-v1") notifyNew();
  });
  document.addEventListener("batevolta:cases-updated", notifyNew);
})();
