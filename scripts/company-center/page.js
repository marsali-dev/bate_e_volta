"use strict";

/* Interface da central. As regras de acesso e os cálculos ficam em módulos próprios. */
document.addEventListener("DOMContentLoaded", () => {
  const account = window.BateVoltaAccount.current();
  if (!account) {
    location.replace("acesso.html?modo=entrar&destino=central");
    return;
  }

  const center = document.querySelector("[data-company-center]");
  const panel = center.querySelector("[data-center-panel]");
  const select = center.querySelector("[data-center-select]");
  const tabs = [...center.querySelectorAll("[data-center-tab]")];
  const sections = tabs.map(tab => tab.dataset.centerTab);
  const urls = window.BateVoltaData.pageUrl;
  const money = window.PaymentCalculations.money;
  let current = "";
  let data;

  /* Somente valores de texto são inseridos a partir dos dados das empresas. */
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function link(label, href, className = "center-text-link") {
    const node = element("a", className, label);
    node.href = href;
    return node;
  }

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    }
    catch {
      return {};
    }
  }

  /* Reutiliza a simulação financeira sem criar ou salvar pagamentos. */
  function load() {
    if (window.BateVoltaAccount.current()?.id !== account.id) {
      center.hidden = true;
      location.replace("acesso.html?modo=entrar&destino=central");
      return false;
    }
    const profileId = window.ProfileCore.identity(account.name, account.cnpj);
    const profile = window.CompanyProfiles.get(profileId)
      || window.CompanyProfiles.ensure(account);
    data = window.CompanyCenterData.build({
      account,
      profile,
      publications: window.BateVoltaData.getCases(),
      contracts: window.ContractStore.list(),
      chats: read("bate-volta-conversations-v1"),
      payments: read(window.PaymentStore.key),
      createPayment: window.PaymentSimulation.create,
      summarize: window.PaymentSummary.summarize,
    });
    return true;
  }

  function heading(title, description) {
    const group = element("div", "center-section-heading");
    group.append(element("h2", "", title), element("p", "", description));
    panel.append(group);
  }

  function empty(host, message, action) {
    const box = element("div", "center-empty");
    box.append(element("p", "", message));
    if (action) box.append(action);
    host.append(box);
  }

  function sectionLink(label, section) {
    return link(label, "#" + section, "center-text-link");
  }

  function chatLink(row) {
    return link("Abrir bate-papo", urls("conversas.html", {
      id: row.id,
      perfil: row.role,
    }));
  }

  function contractLink(row) {
    return link("Abrir contrato", urls("contrato.html", {
      id: row.id,
      perfil: row.role,
    }));
  }

  /* Indicadores usam os registros atuais, inclusive quando o total é zero. */
  function overview() {
    heading("Visão geral", "Acompanhe as atividades da sua empresa neste navegador.");
    const cards = element("div", "center-metrics");
    const firstChat = data.conversations.find(item => item.unread) || data.conversations[0];
    const chatUrl = firstChat
      ? urls("conversas.html", { id: firstChat.id, perfil: firstChat.role })
      : urls("conversas.html");
    const metrics = [
      ["Oportunidades compatíveis", data.opportunities.length, "oportunidades"],
      ["Problemas publicados", data.own.length, "meus-problemas"],
      ["Propostas recebidas", data.received, "meus-problemas"],
      ["Propostas enviadas", data.sent.length, "contratos"],
      ["Mensagens não lidas", data.unread, null],
      ["Assinaturas pendentes", data.pendingSignatures, "contratos"],
      ["Serviços em execução", data.executing, "contratos"],
      ["Previsto a receber", money(data.receivable), "financeiro"],
      ["Previsto a pagar", money(data.payable), "financeiro"],
    ];
    metrics.forEach(([label, value, section]) => {
      const card = element("article", "center-metric");
      card.append(element("span", "", label), element("strong", "", value));
      if (section) card.append(sectionLink("Ver detalhes →", section));
      else card.append(link("Abrir bate-papo →", chatUrl));
      cards.append(card);
    });
    panel.append(cards);

    const next = element("section", "center-next");
    next.append(element("h3", "", "Próximas ações"));
    const actions = [];
    if (data.pendingSignatures) {
      actions.push(["Revisar assinaturas pendentes", "#contratos"]);
    }
    if (data.unread) actions.push(["Ler mensagens", chatUrl]);
    if (data.opportunities.length) actions.push(["Ver oportunidades", "#oportunidades"]);
    if (data.own.length) actions.push(["Acompanhar meus problemas", "#meus-problemas"]);
    if (actions.length) {
      actions.forEach(([label, href]) => next.append(link(label + " →", href)));
    }
    else {
      empty(next, "Nenhuma ação pendente no momento.",
        link("Buscar problemas", urls("buscar-solucoes.html")));
    }
    panel.append(next);
  }

  function row(host, title, detail, actions = []) {
    const card = element("article", "center-row");
    const content = element("div", "center-row-content");
    content.append(element("h3", "", title), element("p", "", detail));
    card.append(content);
    if (actions.length) {
      const links = element("div", "center-row-actions");
      links.append(...actions);
      card.append(links);
    }
    host.append(card);
  }

  function profileLink(name, cnpj) {
    return link("Ver perfil", window.ProfileLinks.url(name, cnpj));
  }

  /* Os filtros atualizam só a lista, mantendo o foco no campo de busca. */
  function opportunities() {
    heading("Oportunidades", "Problemas compatíveis com as áreas e especialidades do seu perfil.");
    const filters = element("div", "center-filters");
    const searchLabel = element("label", "", "Buscar por nome ou problema");
    const search = element("input");
    search.type = "search";
    search.placeholder = "Empresa ou problema";
    searchLabel.append(search);
    const categoryLabel = element("label", "", "Categoria");
    const category = element("select");
    category.append(new Option("Todas as categorias", ""));
    [...new Set(data.opportunities.map(item => item.record.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "pt-BR"))
      .forEach(value => category.append(new Option(value, value)));
    categoryLabel.append(category);
    filters.append(searchLabel, categoryLabel);
    const list = element("div", "center-list");
    panel.append(filters, list);

    function renderList() {
      list.replaceChildren();
      const query = window.ProfileCore.normalize(search.value);
      const found = data.opportunities.filter(({ record }) => {
        const text = window.ProfileCore.normalize(
          [record.company, record.title, record.description].join(" ")
        );
        return (!query || text.includes(query)) && (!category.value || record.category === category.value);
      });
      if (!found.length) {
        empty(list, data.opportunities.length
          ? "Nenhuma oportunidade corresponde aos filtros."
          : "Nenhuma oportunidade compatível por enquanto.",
        link("Ajustar perfil", window.ProfileLinks.url(account.name, account.cnpj)));
      }
      found.forEach(({ record }) => row(
        list,
        record.title,
        [record.company, record.category, record.region].filter(Boolean).join(" · "),
        [
          profileLink(record.company, record.cnpj),
          link("Ver e oferecer serviço", urls("buscar-solucoes.html", {
            termo: record.title,
            empresa: record.company,
          })),
        ]
      ));
    }
    search.addEventListener("input", renderList);
    category.addEventListener("change", renderList);
    renderList();
  }

  const problemLabels = {
    open: "Não resolvido",
    progress: "Em resolução",
    resolved: "Resolvido",
  };

  function problems() {
    heading("Meus problemas", "Publicações da empresa e propostas recebidas.");
    panel.append(link("Publicar problema", urls("reclamacoes.html"), "center-primary-link"));
    ["open", "progress", "resolved"].forEach(status => {
      const group = element("section", "center-group");
      group.append(element("h3", "", problemLabels[status]));
      const found = data.own.filter(item => item.status === status);
      if (!found.length) empty(group, "Nenhuma publicação nesta situação.");
      found.forEach(item => {
        const offers = window.ProposalStore.list(item);
        const accepted = offers.filter(offer => offer.accepted).length;
        const actions = [link("Gerenciar publicação", urls("minhas-publicacoes.html"))];
        data.conversations.filter(chat => chat.publication.id === item.id)
          .forEach(chat => actions.push(chatLink(chat)));
        row(group, item.title,
          item.category + " · " + offers.length + " proposta(s) · " + accepted + " aceita(s)",
          actions);
        offers.forEach(offer => {
          const chat = data.conversations.find(entry =>
            entry.publication.id === item.id && entry.offer.id === offer.id);
          row(group, offer.supplier,
            [offer.service, offer.accepted ? "Proposta aceita" : "Proposta recebida"]
              .filter(Boolean).join(" · "),
            [profileLink(offer.supplier, offer.cnpj), ...(chat ? [chatLink(chat)] : [])]);
        });
      });
      panel.append(group);
    });
  }

  function contracts() {
    heading("Contratos", "Minutas, assinaturas e serviços ligados à sua empresa.");
    if (!data.contracts.length) {
      empty(panel, "Nenhum contrato disponível para esta empresa.",
        link("Abrir bate-papos", urls("conversas.html")));
    }
    data.contracts.forEach(item => {
      const contract = item.contract;
      const labels = {
        draft: "Minuta em preparação",
        pending: contract.signatures?.[item.role]
          ? "Aguardando a outra empresa" : "Aguardando sua assinatura",
        closed: item.state ? window.PaymentStatus.serviceLabel(item.state) : "Assinado",
      };
      const peer = item.role === "publicador" ? item.offer.supplier : item.publication.company;
      const value = contract.data?.valueCents;
      const deadline = window.PaymentCalculations.dateLabel(contract.data?.deadline);
      const status = contract.changeRequest && contract.status === "pending"
        ? "Revisão solicitada" : labels[contract.status] || "Em revisão";
      const detail = [peer, status,
        Number.isFinite(value) ? money(value) : "Valor a definir", "Prazo: " + deadline].join(" · ");
      const actions = [contractLink(item), chatLink(item)];
      if (contract.status === "closed") {
        actions.push(link("Financeiro beta", urls("pagamentos.html", {
          id: item.id, perfil: item.role,
        })));
      }
      row(panel, item.publication.title, detail, actions);
    });
    const sentWithoutContract = data.sent.filter(item =>
      !data.contracts.some(contract => contract.id === item.id));
    if (sentWithoutContract.length) {
      const group = element("section", "center-group");
      group.append(element("h3", "", "Propostas enviadas"));
      sentWithoutContract.forEach(item => row(group, item.publication.title,
        item.publication.company + " · Aguardando contrato", [chatLink(item)]));
      panel.append(group);
    }
  }

  function finance() {
    heading("Financeiro", "Valores demonstrativos da beta. Nenhum pagamento real é processado.");
    const cards = element("div", "center-metrics");
    [
      ["Previsto a receber", data.receivable],
      ["Previsto a pagar", data.payable],
      ["Pago na simulação", data.paid],
      ["Repasse simulado", data.released],
    ].forEach(([label, value]) => {
      const card = element("article", "center-metric");
      card.append(element("span", "", label), element("strong", "", money(value)));
      cards.append(card);
    });
    panel.append(cards);
    const signed = data.contracts.filter(item => item.contract.status === "closed");
    if (!signed.length) {
      empty(panel, "Os valores aparecem após a assinatura de um contrato.");
    }
    signed.forEach(item => {
      const totals = item.totals;
      const detail = totals
        ? "Comissão prevista " + money(totals.plannedCommission) +
          " · Tarifa simulada " + money(totals.plannedMethod)
        : "Simulação indisponível para esta versão do contrato.";
      row(panel, item.publication.title,
        detail,
        [link("Abrir painel financeiro", urls("pagamentos.html", {
          id: item.id, perfil: item.role,
        }))]);
    });
  }

  const renderers = {
    "visao-geral": overview,
    oportunidades: opportunities,
    "meus-problemas": problems,
    contratos: contracts,
    financeiro: finance,
  };

  /* O hash permite voltar e compartilhar links de navegação sem dados privados. */
  function render() {
    const requested = location.hash.slice(1);
    current = sections.includes(requested) ? requested : "visao-geral";
    tabs.forEach(tab => {
      if (tab.dataset.centerTab === current) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    select.value = current;
    panel.replaceChildren();
    renderers[current]();
    panel.dataset.section = current;
  }

  select.addEventListener("change", () => { location.hash = select.value; });
  window.addEventListener("hashchange", render);
  window.addEventListener("pageshow", () => {
    if (load()) render();
  });
  window.addEventListener("storage", event => {
    if (event.key && ![
      window.BateVoltaData.caseStoreKey,
      window.ContractStore.key,
      window.PaymentStore.key,
      window.CompanyProfiles.key,
      "bate-volta-conversations-v1",
    ].includes(event.key)) return;
    window.BateVoltaData.refreshCaseViews();
    if (load()) render();
  });

  center.querySelector("[data-center-welcome]").textContent = account.demo
    ? "Perfil de teste da beta · " + account.name
    : "Empresa conectada: " + account.name;
  center.querySelector("[data-center-profile]").href = window.ProfileLinks.url(account.name, account.cnpj);
  load();
  render();
  center.hidden = false;
});
