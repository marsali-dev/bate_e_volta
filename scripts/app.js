"use strict";

const SCRIPT_URL = document.currentScript?.src || new URL("scripts/app.js", document.baseURI).href;
const SITE_ROOT = new URL("../", SCRIPT_URL);
function assetUrl(fileName) {
  return new URL("assets/" + fileName, SITE_ROOT).href;
}
function pageUrl(fileName, params = {}) {
  const url = new URL("pages/" + fileName, SITE_ROOT);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.href;
}
const STORE = "bate-volta-final-v1";
const DEMO_LOGOS = {
  "Atlas Logística": assetUrl("atlas-logistica.svg"),
  "Verifica Lote Consultoria": assetUrl("verifica-lote.svg")
};
const SEED = [
  {
    id: "s1",
    company: "Atlas Logística",
    logo: assetUrl("atlas-logistica.svg"),
    sector: "Logística e transporte",
    title: "Atraso recorrente nas entregas está parando a produção",
    category: "Logística",
    description: "Três remessas chegaram fora do prazo. Precisamos alinhar uma previsão confiável para a produção.",
    region: "Campinas, SP",
    status: "open",
    date: "2026-12-14T12:10:00",
    verified: true
  },
  {
    id: "s2",
    company: "Nexo Sistemas",
    sector: "Tecnologia e sistemas",
    title: "Integração de estoque não atualiza os pedidos",
    category: "Tecnologia",
    description: "As quantidades ficam diferentes entre os sistemas e a equipe faz conferência manual.",
    region: "São Paulo, SP",
    status: "open",
    date: "2026-12-14T10:35:00",
    verified: true
  },
  {
    id: "s3",
    company: "Metalúrgica Horizonte",
    sector: "Fornecedores e indústria",
    title: "Lotes chegaram sem certificado de qualidade",
    category: "Fornecedores",
    description: "Sem os documentos dos dois últimos lotes, os materiais não podem entrar na produção.",
    region: "Sorocaba, SP",
    status: "progress",
    date: "2026-12-13T17:45:00",
    verified: true,
    offer: {
      supplier: "Verifica Lote Consultoria",
      service: "Especialista em qualidade",
      region: "Sudeste",
      proposal: "A proposta é conferir os certificados recebidos e montar um checklist simples para validar os próximos lotes."
    }
  },
  {
    id: "s4",
    company: "Grupo Vale Norte",
    title: "Cobrança duplicada em faturas de serviço",
    category: "Financeiro",
    description: "Duas unidades foram cobradas em duplicidade. Os comprovantes foram enviados para correção.",
    region: "Curitiba, PR",
    status: "open",
    date: "2026-12-13T14:20:00",
    verified: true
  },
  {
    id: "s5",
    company: "FarmaSul Distribuição",
    title: "Pedido urgente chegou incompleto",
    category: "Logística",
    description: "Os itens faltantes são essenciais para a operação de uma rede de clínicas.",
    region: "Porto Alegre, RS",
    status: "open",
    date: "2026-12-12T15:00:00",
    verified: true
  },
  {
    id: "s6",
    company: "Arco Facilities",
    sector: "Administração e serviços",
    title: "Equipe de manutenção sem acesso aos chamados",
    category: "Tecnologia",
    description: "Após uma mudança de permissões, a equipe perdeu o acesso aos chamados.",
    region: "Santos, SP",
    status: "resolved",
    date: "2026-12-12T09:30:00",
    verified: true,
    responseTime: "1 dia",
    resolution: "A equipe revisou as permissões do sistema e restabeleceu o acesso de todos os responsáveis.",
    resolvedBy: "Conecta TI",
    offer: { supplier: "Conecta TI", service: "Tecnologia", proposal: "Revisão de permissões." },
    completion: { offerId: "legacy", completedAt: "2026-12-13T12:00:00Z", reviews: {
      publicador: { rating: 5, reviewer: "Arco Facilities", recipient: "Conecta TI",
        comment: "A equipe restabeleceu os acessos dentro do prazo.", createdAt: "2026-12-13T12:00:00Z" },
      proponente: { rating: 4, reviewer: "Conecta TI", recipient: "Arco Facilities",
        comment: "A comunicação foi clara durante a revisão.", createdAt: "2026-12-13T13:00:00Z" },
    } }
  },
  {
    id: "s7",
    company: "Oficina Central Peças",
    title: "Previsão de reposição não foi compartilhada",
    category: "Estoque",
    description: "O fornecedor ainda não informou quando os componentes em falta estarão disponíveis.",
    region: "Ribeirão Preto, SP",
    status: "open",
    date: "2026-12-11T11:00:00"
  },
  {
    id: "s8",
    company: "Brava Embalagens",
    title: "Divergência no padrão do lote impresso",
    category: "Fornecedores",
    description: "O material chegou diferente da amostra aprovada e aguarda substituição.",
    region: "Jundiaí, SP",
    status: "resolved",
    date: "2026-12-10T16:00:00",
    verified: true,
    responseTime: "2 dias",
    offer: { supplier: "Oficina Gráfica Norte", service: "Fornecedores", proposal: "Reimpressão do lote." },
    completion: { offerId: "legacy", completedAt: "2026-12-12T12:00:00Z", reviews: {
      publicador: { rating: 3, reviewer: "Brava Embalagens", recipient: "Oficina Gráfica Norte",
        comment: "O lote foi corrigido, com espaço para melhorar o prazo.", createdAt: "2026-12-12T12:00:00Z" },
      proponente: { rating: 4, reviewer: "Oficina Gráfica Norte", recipient: "Brava Embalagens",
        comment: "As especificações foram enviadas com clareza.", createdAt: "2026-12-12T13:00:00Z" },
    } }
  },
  {
    id: "s9",
    company: "Estúdio Ponto",
    title: "Integração automática para conciliar pedidos e estoque",
    category: "Programação",
    description: "A equipe precisa conectar os pedidos ao controle de estoque sem depender de planilhas manuais.",
    region: "Recife, PE",
    status: "open",
    date: "2026-12-09T14:25:00",
    verified: true
  },
  {
    id: "s10",
    company: "Clube Horizonte",
    title: "Agenda de manutenção das quadras não é compartilhada",
    category: "Esportes",
    description: "As equipes recebem informações diferentes sobre a disponibilidade dos espaços esportivos.",
    region: "Santos, SP",
    status: "open",
    date: "2026-12-09T11:10:00",
    verified: true
  },
  {
    id: "s11",
    company: "Ponto Norte Gestão",
    title: "Solicitações administrativas ficam sem acompanhamento",
    category: "Administração",
    description: "Os pedidos internos não têm um responsável ou uma previsão de conclusão visível.",
    region: "Belo Horizonte, MG",
    status: "open",
    date: "2026-12-08T16:40:00",
    verified: true
  }].concat(window.ProfileDemo?.publications || []);
const BEST = [["Vértice Equipamentos",
  "9,6",
  "98% resolvidos"],
["Ponto Norte Integrações",
  "9,4",
  "96% resolvidos"],
["Conta Clara Consultoria",
  "9,2",
  "94% resolvidos"],
["Arco Facilities",
  "9,0",
  "92% resolvidos"],
["Brava Embalagens",
  "8,8",
  "90% resolvidos"]];
const MOST = [["Atlas Logística",
  38,
  42],
["Nexo Sistemas",
  31,
  61],
["FarmaSul Distribuição",
  27,
  74],
["Grupo Vale Norte",
  24,
  86],
["Oficina Central Peças",
  19,
  53]];
let deletedPublicationIds = new Set();
let cases = loadCases(),
  marketCategory = "all",
  mineFilter = "all",
  marketTerm = "",
  marketRegion = "",
  marketCompany = "",
  companySearchTerm = "",
  companyCategory = "all",
  toastTimer;
function loadCases() {
  try {
    const value = JSON.parse(localStorage.getItem(STORE)),
      saved = Array.isArray(value) ? value : [],
      ids = new Set(saved.map(x => x.id));
    deletedPublicationIds = new Set(saved.filter(x => x.deleted).map(x => x.id));
    return [...SEED.filter(x =>
      !ids.has(x.id)).map(x =>
      ({
        ...x
      })),
    ...saved.filter(x => !x.deleted)].map(item => ServiceReviews.restoreLegacy(item))
  }
  catch (e) {
    return SEED.map(x => ServiceReviews.restoreLegacy({ ...x }))
  }
}
function saveCases() {
  try {
    const tombstones = [...deletedPublicationIds].map(id => ({ id, deleted: true }));
    localStorage.setItem(STORE, JSON.stringify([...cases, ...tombstones]));
    document.dispatchEvent(new CustomEvent("batevolta:cases-updated"));
    return true;
  }
  catch (e) {
    notify("O navegador não conseguiu salvar os dados.");
    return false;
  }
}

// Confirma a exclusão e mantém os demais problemas intactos.
async function confirmPublicationDeletion(id) {
  const publication = cases.find(item => item.id === id && item.mine);
  if (!publication) return;

  const confirmed = await window.PublicationDeletion.confirm(publication.title);
  if (!confirmed) return;

  // Recarrega para não sobrescrever alterações feitas em outra aba.
  const previous = loadCases();
  const current = previous.find(item => item.id === id && item.mine);
  if (!current) {
    cases = previous;
    renderMine();
    notify("Este problema não está mais disponível.");
    return;
  }

  cases = previous.filter(item => item.id !== id);
  deletedPublicationIds.add(id);
  if (!saveCases()) {
    deletedPublicationIds.delete(id);
    cases = previous;
    return;
  }
  renderMine();
  notify("Problema excluído.");
}
function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g,
    c =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }
    [c]))
}
function initials(v) {
  return String(v ||
    "").trim().split(/\s+/).slice(0,
      2).map(x =>
        x[0] ||
        "").join("").toUpperCase()
}
function formatDate(v) {
  const d = new Date(v);
  return isNaN(+d) ? "agora" : new Intl.DateTimeFormat("pt-BR",
    {
      day: "2-digit",
      month: "short"
    }).format(d).replace(".",
      "")
}
function statusSvg(state) {
  if (state === "open") return '<svg viewBox="0 0 32 32" role="img" aria-label="Não resolvido"><circle cx="16" cy="16" r="14" fill="#DC2626"/><circle cx="11" cy="13" r="1.5" fill="#FFFFFF"/><circle cx="21" cy="13" r="1.5" fill="#FFFFFF"/><path d="M10 22c1.8-4 10.2-4 12 0" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><path d="m9 9 5 2M23 9l-5 2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>';
  if (state === "progress") return '<svg viewBox="0 0 32 32" role="img" aria-label="Em resolução"><circle cx="16" cy="16" r="14" fill="#2D6F8F"/><path d="M8 15a8 8 0 0 1 16 0v2H8zM7 17h18M13 10v4M19 10v4" fill="#FFFFFF"/><circle cx="12" cy="20" r="1.2" fill="#FFFFFF"/><circle cx="20" cy="20" r="1.2" fill="#FFFFFF"/><path d="M12 24c2-2 6-2 8 0" fill="none" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round"/></svg>';
  return '<svg viewBox="0 0 32 32" role="img" aria-label="Resolvido"><circle cx="16" cy="16" r="14" fill="#16A34A"/><circle cx="11" cy="13" r="1.5" fill="#FFFFFF"/><circle cx="21" cy="13" r="1.5" fill="#FFFFFF"/><path d="M10 18c2 6 10 6 12 0" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>'
}
function statusLabel(state) {
  return state === "progress" ? "Em resolução" : state === "resolved" ? "Resolvido" : "Não resolvido"
}
function logoHtml(value,
  name, cnpj) {
  const src = value ||
    DEMO_LOGOS[name] ||
    "";
  const markup = '<span class="company-logo">' + (src ? '<img loading="lazy" decoding="async" src="' + esc(src) + '" alt="Logo de ' + esc(name) + '">' : esc(initials(name))) + '</span>';
  return window.ProfileLinks ? ProfileLinks.logo(name, cnpj, markup) : markup
}
function statusHtml(state) {
  return '<span class="status"><span class="status-icon">' + statusSvg(state) + '</span><span>' + statusLabel(state) + '</span></span>'
}
// Mostra cada empresa em uma linha própria, com acesso à conversa correspondente.
function proposalsHtml(publication, currentPage) {
  const offers = ProposalStore.list(publication);
  if (!offers.length) return "";

  const rows = offers.map((offer) => {
    const chatId = ProposalStore.conversationId(publication.id, offer.id);
    const logo = offer.logo || DEMO_LOGOS[offer.supplier] || "";
    const accepted = Boolean(offer.accepted);
    const controls = currentPage === "mine" ? (
      '<button class="proposal-chat" type="button" data-open-chat="' + esc(chatId) + '">Bate-papo</button>' +
      (publication.status !== "resolved"
        ? '<button class="proposal-check" type="button" data-accept-offer="' + esc(offer.id) +
          '" data-publication="' + esc(publication.id) + '" aria-pressed="' + accepted + '">' +
          (accepted ? "Aceita" : "Aceitar proposta") + '</button>'
        : "")
    ) : "";

    return '<li class="proposal-row"><div class="response-company">' +
      logoHtml(logo, offer.supplier, offer.cnpj) +
      '<span><strong>' + ProfileLinks.link(offer.supplier, offer.cnpj) + '</strong><small>' +
      esc(offer.service || "Empresa parceira") + '</small></span></div>' +
      '<p>' + esc(offer.proposal) + '</p>' +
      (accepted && currentPage !== "mine" ? '<span class="proposal-accepted">✓ Aceita</span>' : "") +
      (controls ? '<div class="proposal-actions">' + controls + '</div>' : "") + '</li>';
  }).join("");

  return '<aside class="case-response case-offer"><span class="response-label">EMPRESAS QUE OFERECERAM O SERVIÇO</span>' +
    '<p class="proposal-count">' + offers.length + ' de ' + ProposalStore.limit + ' propostas</p>' +
    '<ul class="proposal-list">' + rows + '</ul>' +
    (offers.length > 1 ? '<button class="proposal-chat" type="button" data-compare-proposals="' + esc(publication.id) + '">Comparar propostas</button>' : "") + '</aside>';
}

function caseHtml(item,
  canOffer,
  canResolve) {
  let response = "";
  if (ProposalStore.list(item).length) {
    response = proposalsHtml(item, document.body.dataset.page);
  }
  else if (item.status === "resolved" &&
    item.resolution) {
    response = '<aside class="case-response case-resolution"><span class="response-label">COMO FOI RESOLVIDO</span><p>'
      + esc(item.resolution) + '</p>'
      + (item.resolvedBy ? '<small>Com apoio de ' + esc(item.resolvedBy) + '</small>' : "")
      + '</aside>';
  }
  else if (item.status === "open") {
    response = '<aside class="case-response case-waiting"><span class="response-label">ABERTO A NOVAS PROPOSTAS</span><p>Empresas com experiência nesta área podem apresentar uma ideia para ajudar.</p></aside>';
  }
  let action = "";
  if (canOffer && item.status !== "resolved" &&
    ProposalStore.list(item).length < ProposalStore.limit) {
    action += '<button class="btn btn-primary" data-offer="' + esc(item.id) + '">Oferecer serviço</button>';
  }
  if (canResolve &&
    item.status === "progress") {
    action += '<button class="btn btn-primary" data-resolve="' + esc(item.id) + '">Marcar resolvido</button>';
  }
  // A exclusão aparece somente nas publicações da área da própria empresa.
  if (document.body.dataset.page === "mine" && item.mine) {
    action += '<button class="btn delete-publication" type="button" data-delete-publication="' + esc(item.id) + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>' +
      '<span>Excluir problema</span></button>';
  }
  return '<article class="case-card" id="publication-' + esc(item.id) + '"><div class="case-main"><div class="case-head">'
    + logoHtml(item.logo,
      item.company, item.cnpj)
    + ProfileLinks.link(item.company, item.cnpj, item.company, "company-name profile-link")
    + (item.verified ? '<span class="verified">✓ Verificada</span>' : "")
    + '<time class="case-date">' + esc(item.when ||
      formatDate(item.date)) + '</time></div>'
    + '<h3>' + esc(item.title) + '</h3><p class="case-description">' + esc(item.description) + '</p>'
    + '<div class="case-meta"><span class="chip">' + esc(item.category) + '</span>'
    + (item.sector ? '<span class="chip sector-chip">' + esc(item.sector) + '</span>' : "")
    + (item.region ? '<span class="chip region">⌖ ' + esc(item.region) + '</span>' : "")
    + statusHtml(item.status) + '</div>' + (window.ReviewDisplay?.summary(item) || "") +
    '<div class="case-actions"><small>Publicado em '
    + formatDate(item.date) + (item.responseTime ? ' · resolvido em ' + esc(item.responseTime) : "")
    + '</small>' + (action ? '<div class="case-action-buttons">' + action + '</div>' : "")
    + '</div></div>' + response + '</article>';
}
function notify(message) {
  const toast = document.querySelector(".toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() =>
    toast.classList.remove("show"),
    3000)
}
function compressLogo(file) {
  return new Promise((resolve,
    reject) => {
    if (!file) {
      resolve("");
      return
    }
    if (!["image/png",
      "image/jpeg",
      "image/webp"].includes(file.type) ||
      file.size > 3 * 1024 * 1024) {
      reject(new Error("Use PNG, JPG ou WebP com até 3 MB."));
      return
    }
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("Não foi possível ler o logo."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () =>
        reject(new Error("Não foi possível abrir o logo."));
      image.onload = () => {
        const scale = Math.min(1,
          240 / Math.max(image.width,
            image.height)),
          canvas = document.createElement("canvas");
        canvas.width = Math.max(1,
          Math.round(image.width * scale));
        canvas.height = Math.max(1,
          Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image,
          0,
          0,
          canvas.width,
          canvas.height);
        resolve(canvas.toDataURL("image/webp",
          .82))
      };
      image.src = reader.result
    };
    reader.readAsDataURL(file)
  })
}
/* Libera a URL temporária da imagem escolhida no formulário. */
const logoPreviewUrls = new WeakMap();
function clearLogoPreview(box) {
  const url = logoPreviewUrls.get(box);
  if (url) URL.revokeObjectURL(url);
  logoPreviewUrls.delete(box);
  box.replaceChildren();
  box.hidden = true;
}
function setLogoPickerLabel(input, selected) {
  const label = [...(input.labels || [])].find((item) =>
    item.classList.contains("logo-picker-button"));
  if (label) label.textContent = selected ? "Trocar imagem" : "Escolher imagem";
}
function previewLogo(inputId,
  previewId) {
  const input = document.getElementById(inputId),
    box = document.getElementById(previewId),
    file = input.files[0];
  clearLogoPreview(box);
  setLogoPickerLabel(input, false);
  if (!file) return;
  if (!["image/png",
    "image/jpeg",
    "image/webp"].includes(file.type) ||
    file.size > 3 * 1024 * 1024) {
    input.value = "";
    notify("Use PNG, JPG ou WebP com até 3 MB.");
    return
  }
  const url = URL.createObjectURL(file);
  logoPreviewUrls.set(box, url);
  box.innerHTML = '<span class="company-logo"><img src="' + url + '" alt=""></span>'
    + '<span class="logo-preview-name"></span>'
    + '<button type="button" data-remove-logo="' + inputId + '">Remover</button>';
  box.querySelector(".logo-preview-name").textContent = file.name;
  setLogoPickerLabel(input, true);
  box.hidden = false
}
function resetLogo(inputId,
  previewId) {
  const input = document.getElementById(inputId);
  input.value = "";
  setLogoPickerLabel(input, false);
  const box = document.getElementById(previewId);
  clearLogoPreview(box)
}
function formatCnpj(value) {
  const digits = value.replace(/\D/g, "").slice(0, 14);
  let formatted = digits.slice(0, 2);

  if (digits.length >= 2) formatted += "." + digits.slice(2, 5);
  if (digits.length >= 5) formatted += "." + digits.slice(5, 8);
  if (digits.length >= 8) formatted += "/" + digits.slice(8, 12);
  if (digits.length >= 12) formatted += "-" + digits.slice(12, 14);

  return formatted;
}
const cnpjMaskInputs = new WeakSet();
function setupCnpjInput(input) {
  if (!input || cnpjMaskInputs.has(input)) return;
  cnpjMaskInputs.add(input);

  input.addEventListener("input", () => {
    const cursor = input.selectionStart ?? input.value.length;
    const digitsBeforeCursor = input.value.slice(0, cursor)
      .replace(/\D/g, "").length;
    const formatted = formatCnpj(input.value);

    if (input.value !== formatted) {
      input.value = formatted;
      if (document.activeElement === input) {
        let position = 0;
        let digitsCounted = 0;

        while (position < formatted.length &&
          digitsCounted < digitsBeforeCursor) {
          if (/\d/.test(formatted[position])) digitsCounted += 1;
          position += 1;
        }
        while (position < formatted.length &&
          !/\d/.test(formatted[position])) {
          position += 1;
        }

        input.setSelectionRange(position, position);
      }
    }

    input.setCustomValidity("");
  });
}
function setupCnpj() {
  document.querySelectorAll("[data-cnpj]").forEach((input) => {
    setupCnpjInput(input);
  });
}
function checkCnpj(input) {
  if (!input) return true;
  if (input.value.replace(/\D/g,
    "").length !== 14) {
    input.setCustomValidity("Digite um CNPJ com 14 números.");
    input.reportValidity();
    input.setCustomValidity("");
    return false
  }
  return true
}
function initShared() {
  document.querySelectorAll(".status-icon[data-status]").forEach(el =>
    el.innerHTML = statusSvg(el.dataset.status));
  document.querySelectorAll("[data-year]").forEach(el =>
    el.textContent = new Date().getFullYear());
  const current = document.body.dataset.page;
  document.querySelectorAll(".main-nav a").forEach(a => {
    const name = a.getAttribute("href");
    if ((current === "home" &&
      name === "index.html") ||
      (current === "complaints" &&
        name === "reclamacoes.html") ||
      (current === "market" &&
        name === "buscar-solucoes.html") ||
      (current === "mine" &&
        name === "minhas-publicacoes.html") ||
      (current === "rankings" &&
        name === "rankings.html") ||
      (current === "business" &&
        name === "para-empresas.html")) a.setAttribute("aria-current",
          "page")
  });
  const toggle = document.querySelector(".mobile-nav-toggle");
  if (toggle) toggle.addEventListener("click",
    () => {
      const nav = document.querySelector(".main-nav"),
        open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded",
        String(open))
    });
  // O acesso usa uma página própria e mantém a mesma conta nas páginas do site.
  const account = window.BateVoltaAccount?.current();
  document.querySelectorAll("[data-login]").forEach((button) => {
    let mode = button.dataset.login === "signup" ? "cadastro" : "entrar";
    if (account) {
      if (button.dataset.login === "login" && !button.classList.contains("mobile-login")) {
        button.hidden = true;
        return;
      }
      button.textContent = "Minha conta";
      mode = "conta";
    }
    button.addEventListener("click", () => {
      location.href = pageUrl("acesso.html", { modo: mode });
    });
  });
  document.querySelectorAll("[data-company-search]").forEach(form =>
    form.addEventListener("submit",
      e => {
        const term = form.elements.termo.value.trim();
        if (!term) return;
        e.preventDefault();
        location.href = pageUrl("buscar-solucoes.html", { termo: term })
      }));
  const close = document.querySelector(".dialog-close");
  if (close) close.addEventListener("click",
    () =>
      close.closest("dialog").close());
  setupCnpj()
}
function renderHomeCases(category = "all") {
  const host = document.querySelector("[data-home-cases]");
  if (!host) return;
  const recent = [...cases].sort((a,
    b) =>
    Date.parse(b.date) - Date.parse(a.date)),
    filtered = recent.filter(item =>
      category === "all" ||
      item.category === category);
  let selected = category === "all" ? ["open",
    "progress",
    "resolved"].map(state =>
      recent.find(item =>
        item.status === state)).filter(Boolean) : filtered.slice(0,
          3);
  const ids = new Set(selected.map(item =>
    item.id));
  for (const item of filtered) {
    if (selected.length >= 3) break;
    if (!ids.has(item.id)) {
      selected.push(item);
      ids.add(item.id)
    }
  }
  host.innerHTML = selected.sort((a,
    b) =>
    Date.parse(b.date) - Date.parse(a.date)).map(item =>
      caseHtml(item,
        false,
        false)).join("")
}
function initHome() {
  const form = document.getElementById("homeComplaintSearch");
  if (form) form.addEventListener("submit",
    e => {
      e.preventDefault();
      location.href = pageUrl("reclamacoes.html", { assunto: form.elements.assunto.value.trim() })
    });
  const filters = [...document.querySelectorAll("[data-home-category]")];
  filters.forEach(button =>
    button.addEventListener("click",
      () => {
        filters.forEach(item => {
          const active = item === button;
          item.classList.toggle("active",
            active);
          item.setAttribute("aria-pressed",
            String(active))
        });
        renderHomeCases(button.dataset.homeCategory)
      }));
  renderHomeCases("all")
}
function initComplaint() {
  const form = document.getElementById("complaintForm");
  if (!form) return;
  // A empresa conectada já está identificada; o formulário manual segue disponível sem conta.
  const account = window.BateVoltaAccount?.current();
  if (account) {
    form.elements.company.value = account.name;
    form.elements.cnpj.value = window.BateVoltaAccount.formatCnpj(account.cnpj);
    const stepper = document.querySelector(".stepper");
    if (stepper) stepper.style.display = "none";
    const identity = document.createElement("p");
    identity.className = "publisher-identity";
    identity.textContent = "Publicando como " + account.name;
    form.prepend(identity);
    form.querySelector("[data-next-step]").textContent = "Publicar problema →";
  }
  setupCnpjInput(form.elements.cnpj);
  const params = new URLSearchParams(location.search);
  if (params.get("assunto")) form.elements.title.value = params.get("assunto");
  const sectorField = form.elements.sector;
  const categoryField = form.elements.category;
  const feedback = document.querySelector("[data-sector-feedback]");
  const problemOptions = document.querySelectorAll(
    "[data-problem-category], [data-custom-sector]",
  );
  const markProblemOption = (selectedOption) => {
    problemOptions.forEach((option) => {
      const selected = option === selectedOption;
      option.classList.toggle("selected", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
  };

  document.querySelectorAll("[data-problem-category]").forEach((button) => {
    button.addEventListener("click",
      () => {
        sectorField.value = button.dataset.sector;
        categoryField.value = button.dataset.problemCategory;
        markProblemOption(button);
        feedback.textContent = "Setor selecionado: " + sectorField.value
          + " · Categoria do problema: " + categoryField.value + ".";
      });
  });

  const customSectorInput = document.getElementById("customSectorInput");
  const customSectorButton = document.querySelector("[data-custom-sector]");
  customSectorInput.addEventListener("input", () => {
    customSectorInput.removeAttribute("aria-invalid");
  });
  customSectorButton.addEventListener("click", () => {
    const customSector = customSectorInput.value.trim();
    if (!customSector) {
      customSectorInput.setAttribute("aria-invalid", "true");
      feedback.textContent = "Digite o segmento da sua empresa para selecioná-lo.";
      customSectorInput.focus();
      return;
    }

    sectorField.value = customSector;
    categoryField.value = "Outro";
    markProblemOption(customSectorButton);
    feedback.textContent = "Setor selecionado: " + customSector
      + " · Categoria do problema: Outro.";
  });

  const steps = [...form.querySelectorAll(".wizard-step")];
  const showStep = (stepIndex) => {
    steps.forEach((step,
      index) => {
      step.hidden = index !== stepIndex;
    });
    document.querySelectorAll("[data-step-dot]").forEach((element) => {
      const step = Number(element.dataset.stepDot);
      element.classList.toggle("current",
        step === stepIndex + 1);
      element.classList.toggle("done",
        step < stepIndex + 1);
    });
  };
  form.querySelector("[data-next-step]").addEventListener("click",
    () => {
      const required = [...steps[0].querySelectorAll("[required]")];
      const invalid = required.find((element) =>
        !element.reportValidity());
      if (!invalid) {
        if (account) form.requestSubmit();
        else showStep(1);
      }
    });
  form.querySelector("[data-previous-step]").addEventListener("click",
    () =>
      showStep(0));
  const logo = document.getElementById("issueLogo");
  logo.addEventListener("change",
    () =>
      previewLogo("issueLogo",
        "issueLogoPreview"));
  document.getElementById("issueLogoPreview").addEventListener("click",
    (event) => {
      if (event.target.closest("[data-remove-logo]")) resetLogo("issueLogo",
        "issueLogoPreview");
    });
  form.addEventListener("submit",
    async (event) => {
      event.preventDefault();
      if (!form.reportValidity() ||
        !checkCnpj(form.elements.cnpj)) return;
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        const values = new FormData(form);
        const image = account?.logo || await compressLogo(logo.files[0]);
        cases.unshift({
          id: "case-" + Date.now(),
          title: String(values.get("title")).trim(),
          category: String(values.get("category")),
          description: String(values.get("description")).trim(),
          company: String(values.get("company")).trim(),
          sector: String(values.get("sector") ||
            ""),
          cnpj: String(values.get("cnpj")).replace(/\D/g,
            ""),
          region: String(values.get("region")).trim(),
          logo: image,
          status: "open",
          date: new Date().toISOString(),
          mine: true,
          verified: false,
        });
        saveCases();
        try {
          sessionStorage.setItem("bate-volta-profile", "publicador");
        }
        catch {}
        location.href = pageUrl("minhas-publicacoes.html", { novo: "1" });
      }
      catch (error) {
        notify(error.message);
      }
      finally {
        button.disabled = false;
      }
    });
}
function initMarket() {
  const page = document.body.dataset.page;
  if (page !== "market") return;
  const query = document.getElementById("marketQuery"),
    company = document.getElementById("companyFilter"),
    params = new URLSearchParams(location.search);
  query.value = params.get("termo") ||
    "";
  marketTerm = query.value;
  marketCompany = params.get("empresa") ||
    "";
  company.value = marketCompany;
  const form = document.getElementById("marketSearchForm");
  form.addEventListener("submit",
    e => {
      e.preventDefault();
      marketTerm = query.value.trim();
      renderMarket()
    });
  company.addEventListener("input",
    () => {
      marketCompany = company.value.trim();
      renderMarket()
    });
  const region = document.getElementById("regionFilter");
  region.addEventListener("input",
    () => {
      marketRegion = region.value.trim();
      renderMarket()
    });
  document.querySelectorAll("[data-category]").forEach(button =>
    button.addEventListener("click",
      () => {
        marketCategory = button.dataset.category;
        document.querySelectorAll("[data-category]").forEach(x =>
          x.classList.toggle("active",
            x === button));
        renderMarket()
      }));
  renderMarket()
}
function renderMarket() {
  const host = document.querySelector("[data-market-cases]");
  if (!host) return;
  const term = marketTerm.toLocaleLowerCase("pt-BR"),
    region = marketRegion.toLocaleLowerCase("pt-BR"),
    company = marketCompany.toLocaleLowerCase("pt-BR");
  const found = cases.filter(x =>
    x.status !== "resolved" &&
    (marketCategory === "all" ||
      x.category === marketCategory) &&
    (!term ||
      [x.title,
      x.description,
      x.company,
      x.category,
      x.sector].join(" ").toLocaleLowerCase("pt-BR").includes(term)) &&
    (!company ||
      x.company.toLocaleLowerCase("pt-BR").includes(company)) &&
    (!region ||
      (x.region ||
        "").toLocaleLowerCase("pt-BR").includes(region))).sort((a,
          b) =>
          Date.parse(b.date) - Date.parse(a.date));
  host.innerHTML = found.map(x =>
    caseHtml(x,
      true,
      false)).join("");
  const empty = document.querySelector(".empty-state[data-market-empty]");
  empty.hidden = found.length > 0;
  empty.querySelector("[data-publish-from-search]").href = pageUrl("reclamacoes.html", { assunto: marketTerm });
  document.querySelector("[data-result-count]").textContent = found.length
}
function initMine() {
  if (document.body.dataset.page !== "mine") return;
  const filterButtons = [...document.querySelectorAll("[data-mine-filter]")];
  const chatTab = document.querySelector("[data-mine-view='chat']");
  const casesPanel = document.querySelector("[data-mine-cases-panel]");
  const chatPanel = document.querySelector("[data-mine-chat-panel]");
  const setView = (view) => {
    const showChat = view === "chat";
    casesPanel.hidden = showChat;
    chatPanel.hidden = !showChat;
    chatTab.classList.toggle("active", showChat);
    chatTab.setAttribute("aria-selected", String(showChat));
    filterButtons.forEach((button) => {
      const selected = !showChat && button.dataset.mineFilter === mineFilter;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    if (showChat) {
      document.dispatchEvent(new CustomEvent("batevolta:chat-view-opened"));
    }
  };

  document.querySelectorAll("[data-mine-filter]").forEach(button =>
    button.addEventListener("click",
      () => {
        mineFilter = button.dataset.mineFilter;
        setView("cases");
        renderMine()
      }));
  chatTab.addEventListener("click", () => setView("chat"));
  document.querySelector("[data-my-cases]").addEventListener("click", (event) => {
    const deleteButton = event.target.closest("[data-delete-publication]");
    if (deleteButton) {
      confirmPublicationDeletion(deleteButton.dataset.deletePublication);
      return;
    }
    const check = event.target.closest("[data-accept-offer]");
    if (check) {
      const publication = cases.find((item) => item.id === check.dataset.publication);
      if (!publication || !ProposalStore.toggleAccepted(publication, check.dataset.acceptOffer)) return;
      const accepted = ProposalStore.list(publication)
        .find((offer) => offer.id === check.dataset.acceptOffer).accepted;
      saveCases();
      renderMine();
      notify(accepted ? "Proposta marcada como aceita." : "Aceite da proposta desfeito.");
      return;
    }
    const button = event.target.closest("[data-open-chat]");
    if (!button) return;
    setView("chat");
    document.dispatchEvent(new CustomEvent("batevolta:select-chat", {
      detail: { caseId: button.dataset.openChat },
    }));
  });

  renderMine();
  const params = new URLSearchParams(location.search);
  const conversationId = params.get("conversa");
  setView(params.get("aba") === "chat" || conversationId ? "chat" : "cases");
  if (new URLSearchParams(location.search).has("novo")) notify("Seu problema foi publicado e está Não resolvido.")
}
function renderMine() {
  const host = document.querySelector("[data-my-cases]");
  if (!host) return;
  const account = window.BateVoltaAccount?.current();
  const list = cases.filter(x =>
    (account ? ServiceReviews.sameCompany(account, x.company, x.cnpj) : x.mine) &&
    (mineFilter === "all" ||
      x.status === mineFilter)).sort((a,
        b) =>
        Date.parse(b.date) - Date.parse(a.date));
  host.innerHTML = list.map(x =>
    caseHtml(x,
      false,
      true)).join("");
  document.querySelector("[data-mine-empty]").hidden = list.length > 0
}
function initRankings() {
  const bestHost = document.querySelector("[data-best-ranking]"),
    mostHost = document.querySelector("[data-most-ranking]");
  if (!bestHost) return;
  bestHost.innerHTML = BEST.map((x,
    i) =>
    '<li class="rank-row"><span class="rank-number">' + String(i + 1).padStart(2,
      "0") + '</span>' + logoHtml("",
        x[0]) + '<span class="rank-name"><strong>' + esc(x[0]) + '</strong><span class="rank-detail">✓ Verificada · ' + x[2] + '</span></span><span class="rank-score">' + x[1] + '<small>/10</small></span></li>').join("");
  mostHost.innerHTML = MOST.map((x,
    i) =>
    '<li class="rank-row"><span class="rank-number">' + String(i + 1).padStart(2,
      "0") + '</span>' + logoHtml("",
        x[0]) + '<span class="rank-name"><strong>' + esc(x[0]) + '</strong><span class="rank-detail">' + x[1] + ' problemas nesta semana</span></span><span class="rank-rate">' + x[2] + '%</span><span class="rank-bar"><i style="width:' + x[2] + '%"></i></span></li>').join("")
}
function initOffer() {
  const form = document.getElementById("offerForm");
  if (!form) return;
  form.elements.proposal.addEventListener("input", () => {
    form.elements.proposal.setCustomValidity("");
  });
  document.addEventListener("click",
    e => {
      const button = e.target.closest("[data-offer]");
      if (!button) return;
      document.getElementById("offerCaseId").value = button.dataset.offer;
      const record = cases.find(x =>
        x.id === button.dataset.offer);
      document.getElementById("offerContext").textContent = record.company + " · " + record.title;
      document.querySelector(".offer-dialog").showModal()
    });
  document.getElementById("supplierLogo").addEventListener("change",
    () =>
      previewLogo("supplierLogo",
        "supplierLogoPreview"));
  document.getElementById("supplierLogoPreview").addEventListener("click",
    e => {
      if (e.target.closest("[data-remove-logo]")) resetLogo("supplierLogo",
        "supplierLogoPreview")
    });
  form.addEventListener("submit",
    async e => {
      e.preventDefault();
      if (!form.reportValidity() ||
        !checkCnpj(form.elements.cnpj)) return;
      if (window.ChatSafety?.containsContact(form.elements.proposal.value)) {
        form.elements.proposal.setCustomValidity(
          "Não inclua contatos pessoais na proposta antes de assinar o contrato.",
        );
        form.elements.proposal.reportValidity();
        return;
      }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        const values = new FormData(form);
        const image = await compressLogo(form.elements.logo.files[0]);
        // Considera propostas que possam ter sido enviadas em outra aba.
        cases = loadCases();
        const record = cases.find((item) =>
          item.id === document.getElementById("offerCaseId").value);
        const offer = {
          supplier: String(values.get("supplier")).trim(),
          cnpj: String(values.get("cnpj")).replace(/\D/g,
            ""),
          service: String(values.get("service")),
          region: String(values.get("region")).trim(),
          proposal: String(values.get("proposal")).trim(),
          valueCents: values.get("amount") ? Math.round(Number(values.get("amount")) * 100) : null,
          deadline: String(values.get("deadline") || ""),
          logo: image,
          sentAt: new Date().toISOString()
        };
        if (!record || !ProposalStore.add(record, offer)) {
          notify("Limite de três propostas atingido ou CNPJ já cadastrado nesta publicação.");
          renderMarket();
          return;
        }
        saveCases();
        try {
          sessionStorage.setItem("bate-volta-profile", "proponente");
        }
        catch {}
        form.reset();
        resetLogo("supplierLogo", "supplierLogoPreview");
        form.closest("dialog").close();
        renderMarket();
        notify("Proposta enviada. Acesse Bate-papos de propostas pelo cabeçalho.");
      }
      catch (error) {
        notify(error.message)
      }
      finally {
        button.disabled = false
      }
    })
}
function buildCompanyCatalog() {
  const directory = new Map();
  const add = (name,
    category) => {
    name = String(name ||
      "").trim();
    if (!name) return null;
    if (!directory.has(name)) directory.set(name,
      {
        name,
        logo: DEMO_LOGOS[name] ||
          "",
        categories: new Set(),
        regions: new Set(),
        problemCount: 0,
        resolvedCount: 0,
        proposalCount: 0,
        verified: false,
        score: "",
        solvedRate: ""
      });
    const item = directory.get(name);
    if (category) item.categories.add(category);
    return item
  };
  cases.forEach(record => {
    const item = add(record.company,
      record.category);
    if (!item) return;
    if (record.sector) item.categories.add(record.sector);
    item.problemCount++;
    if (record.status === "resolved") item.resolvedCount++;
    if (record.verified) item.verified = true;
    if (record.logo) item.logo = record.logo;
    if (record.region) item.regions.add(record.region);
    ProposalStore.list(record).forEach((offer) => {
      const supplier = add(offer.supplier,
        offer.service ||
        "Soluções");
      if (supplier) {
        supplier.proposalCount++;
        if (offer.logo) supplier.logo = offer.logo
      }
    });
  });
  const rankedCategories = ["Fornecedores",
    "Programação",
    "Administração",
    "Administração",
    "Fornecedores"];
  BEST.forEach((row,
    index) => {
    const item = add(row[0],
      rankedCategories[index]);
    item.score = row[1];
    item.solvedRate = row[2];
    item.verified = true
  });
  return [...directory.values()].map(item =>
  ({
    ...item,
    categories: [...item.categories],
    regions: [...item.regions]
  })).sort((a,
    b) =>
    Number((b.score ||
      "0").replace(",",
        ".")) - Number((a.score ||
          "0").replace(",",
            ".")) ||
    b.problemCount - a.problemCount ||
    a.name.localeCompare(b.name,
      "pt-BR"))
}
function companyDirectoryRow(item) {
  const categoryText = item.categories.join(" · ") ||
    "Diversas áreas",
    rating = item.score ? '<span class="directory-score"><strong>' + esc(item.score) + '</strong><small>nota</small></span>' : '<span class="directory-score directory-score-muted"><strong>' + item.problemCount + '</strong><small>problemas</small></span>';
  return '<article class="company-directory-row"><div class="company-directory-identity">' + logoHtml(item.logo,
    item.name) + '<div><strong>' + ProfileLinks.link(item.name) + '</strong>' + (item.verified ? '<span class="verified">✓ Verificada</span>' : '') + '<small>' + esc(categoryText) + '</small></div></div><div class="company-directory-metrics"><span><strong>' + item.problemCount + '</strong><small>problemas</small></span><span><strong>' + item.resolvedCount + '</strong><small>resolvidos</small></span></div>' + rating + '<a class="company-directory-link" href="' + pageUrl("buscar-solucoes.html", { empresa: item.name }) + '">Ver desafios <span aria-hidden="true">→</span></a></article>'
}
function initCompanies() {
  if (document.body.dataset.page !== "companies") return;
  const input = document.getElementById("companyCatalogQuery"),
    form = document.getElementById("companyCatalogSearch"),
    params = new URLSearchParams(location.search);
  input.value = params.get("nome") ||
    "";
  companySearchTerm = input.value.trim();
  form.addEventListener("submit",
    e => {
      e.preventDefault();
      companySearchTerm = input.value.trim();
      renderCompanies()
    });
  input.addEventListener("input",
    () => {
      companySearchTerm = input.value.trim();
      renderCompanies()
    });
  document.querySelectorAll("[data-directory-category]").forEach(button =>
    button.addEventListener("click",
      () => {
        companyCategory = button.dataset.directoryCategory;
        document.querySelectorAll("[data-directory-category]").forEach(item =>
          item.classList.toggle("active",
            item === button));
        renderCompanies()
      }));
  renderCompanies()
}
function renderCompanies() {
  const host = document.querySelector("[data-company-directory]");
  if (!host) return;
  const query = companySearchTerm.toLocaleLowerCase("pt-BR"),
    found = buildCompanyCatalog().filter(item =>
      (companyCategory === "all" ||
        item.categories.includes(companyCategory)) &&
      (!query ||
        [item.name,
        ...item.categories,
        ...item.regions].join(" ").toLocaleLowerCase("pt-BR").includes(query)));
  host.innerHTML = found.map(companyDirectoryRow).join("");
  document.querySelector("[data-company-count]").textContent = found.length;
  document.querySelector("[data-company-empty]").hidden = found.length > 0
}
function initResolve() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-resolve]");
    if (button) window.ServiceReviewsUi?.openCompletion(button.dataset.resolve);
  });
}

// Conclusão e avaliações são salvas juntas no registro local da publicação.
function saveServiceReview(publicationId, role, input, offerId = null) {
  const latest = loadCases();
  const record = latest.find(item => item.id === publicationId);
  if (!record) throw new Error("Publicação não encontrada.");
  const account = window.BateVoltaAccount?.current();
  const updated = { ...record };
  if (offerId !== null) {
    if (account && !ServiceReviews.sameCompany(account, record.company, record.cnpj)) {
      throw new Error("Somente a empresa que publicou pode concluir este serviço.");
    }
    updated.completion = ServiceReviews.complete(record, offerId, input);
    const offer = ServiceReviews.selectedOffer(record, offerId);
    updated.status = "resolved";
    updated.resolvedBy = offer.supplier;
    updated.responseTime = "agora";
    updated.resolution = String(input.summary || "").trim() || "Serviço concluído com " + offer.supplier + ".";
  }
  else {
    if (!ServiceReviews.pending([record], role, account).length) {
      throw new Error("Esta avaliação não está pendente para sua empresa.");
    }
    const review = ServiceReviews.addReview(record, role, input);
    updated.completion = { ...record.completion,
      reviews: { ...record.completion.reviews, [role]: review } };
  }
  cases = latest.map(item => item.id === publicationId ? updated : item);
  if (!saveCases()) {
    cases = latest;
    throw new Error("Não foi possível salvar a avaliação neste navegador.");
  }
  renderMarket();
  renderMine();
  renderHomeCases("all");
  document.dispatchEvent(new CustomEvent("batevolta:reviews-updated"));
  return updated;
}
function notify(message) {
  const toast = document.querySelector(".toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() =>
    toast.classList.remove("show"),
    3000)
}

window.BateVoltaData = {
  getCases: () => cases,
  getDemoCompanies: () => [...BEST, ...MOST].map(row => ({
    name: row[0], logo: DEMO_LOGOS[row[0]] || "",
  })),
  saveServiceReview,
  getChatRecords: () => ProposalStore.conversations(cases),
  getCase: (id) => ProposalStore.conversations(cases).find((record) => record.id === id) ||
    cases.find((record) => record.id === id),
  caseStoreKey: STORE,
  pageUrl,
  refreshCaseViews: () => {
    cases = loadCases();
    renderMarket();
    renderMine();
    renderHomeCases("all");
  }
};

window.addEventListener("storage", (event) => {
  if (event.key === STORE) {
    window.BateVoltaData.refreshCaseViews();
  }
});

document.addEventListener("DOMContentLoaded",
  () => {
    initShared();
    initHome();
    initComplaint();
    initMarket();
    initMine();
    initRankings();
    initOffer();
    initCompanies();
    initResolve()
  });
