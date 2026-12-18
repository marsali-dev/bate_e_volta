"use strict";

/* Página de perfil: leitura pública, edição opcional e divulgação por serviço. */
(function () {
  const escape = window.ProfileLinks.escape;
  const core = window.ProfileCore;
  const store = window.CompanyProfiles;
  const params = new URLSearchParams(location.search);
  const account = window.BateVoltaAccount?.current();
  let tab = "geral";
  let company;
  let profile;
  let owner = false;

  function stars(average) {
    const value = Math.max(0, Math.min(5, average || 0));
    return '<span class="profile-stars" role="img" aria-label="' + value.toFixed(1) +
      ' de 5 estrelas"><span aria-hidden="true">★★★★★</span><span aria-hidden="true" class="profile-stars-fill" style="width:' +
      value * 20 + '%">★★★★★</span></span>';
  }

  function date(value) {
    const parsed = value && new Date(value);
    return parsed && !Number.isNaN(+parsed) ? parsed.toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "Não informado";
  }

  function money(cents) {
    return Number.isSafeInteger(cents) ? (cents / 100).toLocaleString("pt-BR", {
      style: "currency", currency: "BRL",
    }) : "Valor confidencial";
  }

  function chatUrl() {
    if (!account || owner || !company) return null;
    const cases = window.BateVoltaData.getCases();
    for (const record of cases) {
      for (const offer of window.ProposalStore.list(record)) {
        const publisherIsMe = core.matches(account, record.company, record.cnpj);
        const providerIsMe = core.matches(account, offer.supplier, offer.cnpj);
        const publisherIsTarget = core.matches(company, record.company, record.cnpj);
        const providerIsTarget = core.matches(company, offer.supplier, offer.cnpj);
        if (!(publisherIsMe && providerIsTarget) && !(providerIsMe && publisherIsTarget)) continue;
        const url = new URL("pages/conversas.html", window.ProfileLinks.site);
        url.searchParams.set("id", window.ProposalStore.conversationId(record.id, offer.id));
        url.searchParams.set("perfil", publisherIsMe ? "publicador" : "proponente");
        return url.href;
      }
    }
    return null;
  }

  /* Apenas os valores autorizados chegam aos cartões públicos. */
  function serviceFacts(service) {
    const facts = [];
    if (service.days != null) {
      facts.push('<span><small>Tempo de execução</small><strong>' +
        service.days.toLocaleString("pt-BR") + ' dias</strong></span>');
    }
    if (Number.isSafeInteger(service.valueCents)) {
      facts.push('<span><small>Valor cobrado</small><strong>' + money(service.valueCents) + '</strong></span>');
    }
    return facts.length ? '<div class="profile-service-facts">' + facts.join("") + '</div>' : "";
  }

  function serviceCards(services, compact = false) {
    if (!services.length) return '<p class="profile-empty">Nenhum serviço divulgado até o momento.</p>';
    return services.map(service => '<article class="profile-mini-card"><h3>' + escape(service.title) +
      '</h3><p>' + escape(service.category) + ' · ' + date(service.completedAt) + '</p>' +
      (compact ? "" : '<p>' + escape(service.description) + '</p>') + serviceFacts(service) +
      (!compact && service.deadline ? '<p>Prazo previsto: ' + date(service.deadline) + '</p>' : "") +
      (!compact && service.rating != null ? stars(service.rating) : "") +
      (!compact && service.example ? '<small>Exemplo fictício da beta</small>' : "") + '</article>').join("");
  }

  function reviewCards() {
    const reputation = company.reputation;
    if (!reputation.count) return '<p class="profile-empty">Esta empresa ainda não recebeu avaliações.</p>';
    const distribution = [...reputation.distribution].reverse().map((count, index) =>
      '<div class="profile-distribution"><span>' + (5 - index) + ' ★</span><progress max="' +
      reputation.count + '" value="' + count + '"></progress><span>' + count + '</span></div>').join("");
    return '<div class="profile-distributions">' + distribution + '</div>' + company.reviews.map(review =>
      '<article class="profile-mini-card">' + stars(review.rating) + '<p>' +
      escape(review.comment || "Sem comentário.") + '</p><small>' + date(review.createdAt) +
      (review.example ? " · Exemplo fictício" : "") + '</small></article>').join("");
  }

  /* Informações públicas do perfil ficam em cartões próprios. */
  function renderSidebar(description, sectors, specialties) {
    const sidebar = document.querySelector("[data-profile-sidebar]");
    sidebar.innerHTML = '<section class="profile-dashboard-card"><h2>Sobre a empresa</h2><p>' +
      escape(description) + '</p></section><section class="profile-dashboard-card"><h2>Áreas de atuação</h2>' +
      '<div class="profile-area-list"><strong>Setores</strong><p>' +
      escape([...new Set(sectors)].join(" · ") || "Não informados") +
      '</p><strong>Especialidades</strong><p>' + escape(specialties.join(" · ") || "Não informadas") +
      '</p></div></section>';
  }

  function renderTab() {
    const panel = document.querySelector("[data-profile-panel]");
    const services = window.ProfileInsights.publicServices(company, profile);
    const sectors = profile?.sectors?.length ? profile.sectors : [...company.sectors];
    const description = profile?.description || "Descrição ainda não informada.";
    const specialties = profile?.specialties || [];
    document.querySelector("[data-profile-dashboard]").dataset.activeTab = tab;
    renderSidebar(description, sectors, specialties);
    if (tab === "sobre") {
      panel.innerHTML = '<div class="profile-dashboard-card"><h2>Sobre a empresa</h2><p>' + escape(description) + '</p><h3>Setores</h3><p>' +
        escape([...new Set(sectors)].join(" · ") || "Não informados") + '</p><h3>Especialidades</h3><p>' +
        escape(specialties.join(" · ") || "Não informadas") + '</p></div>';
    } else if (tab === "servicos") {
      panel.innerHTML = '<div class="profile-dashboard-card"><h2>Serviços realizados</h2><div class="profile-cards">' +
        serviceCards(services) + '</div></div>';
    } else if (tab === "avaliacoes") {
      panel.innerHTML = '<div class="profile-dashboard-card"><h2>Avaliações</h2>' + reviewCards() + '</div>';
    } else {
      panel.innerHTML = '<section class="profile-dashboard-card"><h2>Visão geral</h2>' +
        '<div class="profile-section-heading"><h3>Serviços recentes</h3>' +
        '<button type="button" data-profile-goto="servicos">Ver serviços →</button></div>' +
        '<div class="profile-cards">' + serviceCards(services.slice(0, 3), true) + '</div></section>';
    }
    document.querySelectorAll("[data-profile-tab]").forEach(button => {
      button.setAttribute("aria-selected", String(button.dataset.profileTab === tab));
    });
  }

  function render() {
    const index = window.ProfileInsights.index();
    const requested = params.get("empresa");
    company = requested ? index.companies.get(requested) || index.find(params.get("nome"), "")
      : account && index.find(account.name, account.cnpj);
    const host = document.querySelector("[data-profile-content]");
    if (!company) {
      host.hidden = false;
      host.innerHTML = '<h1>Perfil empresarial</h1><p>Empresa não encontrada ou acesso ainda não realizado.</p>' +
        '<a href="acesso.html?modo=entrar">Entrar ou criar conta</a>';
      return;
    }
    const example = window.ProfileDemo?.profiles[company.id];
    profile = store.get(company.id) || example;
    document.querySelector("[data-profile-example]").hidden = !example;
    owner = Boolean(account && core.identity(account.name, account.cnpj) === company.id);
    host.hidden = false;
    document.querySelector("[data-profile-name]").textContent = company.name;
    document.querySelector("[data-profile-sector]").textContent =
      (profile?.sectors?.length ? profile.sectors : [...company.sectors]).join(" · ") || "Setor não informado";
    document.querySelector("[data-profile-banner]").dataset.banner = profile?.banner || "ondas";
    const logo = document.querySelector("[data-profile-logo]");
    logo.replaceChildren();
    if (company.logo) {
      const image = document.createElement("img");
      image.src = company.logo;
      image.alt = "Logo de " + company.name;
      logo.append(image);
    } else logo.textContent = company.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
    const rep = company.reputation;
    document.querySelector("[data-profile-reputation]").innerHTML = rep.count
      ? stars(rep.average) + ' <strong>' + rep.average.toFixed(1).replace(".", ",") +
        ' / 5</strong> · ' + rep.count + ' avaliações' : "Sem avaliações";
    document.querySelector("[data-profile-metrics]").innerHTML = window.ProfileMetrics.render(company, profile);
    const message = document.querySelector("[data-profile-message]");
    const url = chatUrl();
    message.hidden = !url;
    if (url) message.href = url;
    document.querySelector("[data-profile-edit]").hidden = !owner;
    renderTab();
  }

  function edit() {
    if (!owner) return;
    const dialog = document.querySelector("[data-profile-dialog]");
    const form = dialog.querySelector("form");
    form.elements.banner.value = profile?.banner || "ondas";
    form.elements.description.value = profile?.description || "";
    ["sectors", "specialties", "services", "keywords"].forEach(key => {
      form.elements[key].value = (profile?.[key] || []).join(", ");
    });
    form.elements.region.value = profile?.region || "";
    form.elements.estimatedDays.value = profile?.estimatedDays ?? "";
    form.elements.opportunities.checked = Boolean(profile?.opportunities);
    const disclosures = dialog.querySelector("[data-disclosures]");
    disclosures.innerHTML = company.services.length ? company.services.map(service => {
      const choice = profile?.disclosures?.[service.id] || {};
      return '<div class="profile-disclosure" data-service-id="' + escape(service.id) + '"><strong>' +
        escape(service.title) + '</strong><label><input type="checkbox" data-share-service ' +
        (choice.service ? "checked" : "") + '> Divulgar serviço</label><label><input type="checkbox" data-share-price ' +
        (choice.price ? "checked" : "") + '> Mostrar valor cobrado</label>' +
        '<label><input type="checkbox" data-share-time ' + (choice.time ? "checked" : "") +
        '> Mostrar tempo de execução</label></div>';
    }).join("") : '<p>Nenhum serviço concluído para divulgar.</p>';
    dialog.showModal();
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();
    const back = document.querySelector("[data-profile-back]");
    try {
      const referrer = new URL(document.referrer);
      const site = new URL(window.ProfileLinks.site);
      if (referrer.href.startsWith(site.href) && history.length > 1) {
        back.href = referrer.href;
        back.textContent = "← Voltar à página anterior";
        back.addEventListener("click", event => { event.preventDefault(); history.back(); });
      }
    } catch { /* A entrada direta volta ao início. */ }
    document.querySelectorAll("[data-profile-tab]").forEach(button => button.addEventListener("click", () => {
      tab = button.dataset.profileTab;
      renderTab();
    }));
    // O atalho da visão geral usa a mesma navegação das abas.
    document.querySelector("[data-profile-panel]").addEventListener("click", event => {
      const button = event.target.closest("[data-profile-goto]");
      if (!button) return;
      tab = button.dataset.profileGoto;
      renderTab();
      document.querySelector('[data-profile-tab="' + tab + '"]')?.focus();
    });
    const dialog = document.querySelector("[data-profile-dialog]");
    document.querySelector("[data-profile-edit]").addEventListener("click", edit);
    dialog.querySelector("[data-cancel-profile]").addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      const fields = event.currentTarget.elements;
      const split = value => value.split(",").map(item => item.trim()).filter(Boolean);
      try {
        store.save(account, { banner: fields.banner.value, description: fields.description.value,
          sectors: split(fields.sectors.value), specialties: split(fields.specialties.value),
          services: split(fields.services.value), keywords: split(fields.keywords.value),
          region: fields.region.value, estimatedDays: fields.estimatedDays.value,
          opportunities: fields.opportunities.checked });
        const choices = [...dialog.querySelectorAll("[data-service-id]")].map(row => ({
          id: row.dataset.serviceId, service: row.querySelector("[data-share-service]").checked,
          price: row.querySelector("[data-share-price]").checked,
          time: row.querySelector("[data-share-time]").checked,
        }));
        if (choices.length) store.discloseMany(account, choices);
        dialog.close();
        render();
      } catch (error) { dialog.querySelector("[data-profile-error]").textContent = error.message; }
    });
    if (params.get("editar") === "1" && owner) edit();
  });
})();
