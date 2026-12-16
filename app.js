"use strict";
const STORE = "bate-volta-final-v1";
const DEMO_LOGOS = {
  "Atlas Logística": "assets/atlas-logistica.svg",
  "Verifica Lote Consultoria": "assets/verifica-lote.svg"
};
const SEED = [
  {
    id: "s1",
    company: "Atlas Logística",
    logo: "assets/atlas-logistica.svg",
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
    resolvedBy: "Conecta TI"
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
    responseTime: "2 dias"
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
  }];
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
      ids = new Set(saved.map(x =>
        x.id));
    return [...SEED.filter(x =>
      !ids.has(x.id)).map(x =>
      ({
        ...x
      })),
    ...saved]
  }
  catch (e) {
    return SEED.map(x =>
    ({
      ...x
    }))
  }
}
function saveCases() {
  try {
    localStorage.setItem(STORE,
      JSON.stringify(cases))
  }
  catch (e) {
    notify("O navegador não conseguiu salvar os dados.")
  }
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
  name) {
  const src = value ||
    DEMO_LOGOS[name] ||
    "";
  return '<span class="company-logo">' + (src ? '<img src="' + esc(src) + '" alt="Logo de ' + esc(name) + '">' : esc(initials(name))) + '</span>'
}
function statusHtml(state) {
  return '<span class="status"><span class="status-icon">' + statusSvg(state) + '</span><span>' + statusLabel(state) + '</span></span>'
}
function caseHtml(item,
  canOffer,
  canResolve) {
  let response = "";
  if (item.offer) {
    const offerLogo = item.offer.logo || DEMO_LOGOS[item.offer.supplier] || "";
    response = '<aside class="case-response case-offer"><span class="response-label">EMPRESA QUE OFERECEU O SERVIÇO</span><div class="response-company">'
      + (offerLogo ? '<img src="' + esc(offerLogo) + '" alt="Logo de ' + esc(item.offer.supplier) + '">' : "")
      + '<span><strong>' + esc(item.offer.supplier) + '</strong><small>' + esc(item.offer.service ||
        "Empresa parceira") + '</small></span></div><p><strong>Proposta:</strong> '
      + esc(item.offer.proposal) + '</p></aside>';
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
  if (canOffer &&
    item.status === "open") {
    action = '<button class="btn btn-primary" data-offer="' + esc(item.id) + '">Oferecer serviço</button>';
  }
  if (canResolve &&
    item.status === "progress") {
    action = '<button class="btn btn-primary" data-resolve="' + esc(item.id) + '">Marcar resolvido</button>';
  }
  return '<article class="case-card"><div class="case-main"><div class="case-head">'
    + logoHtml(item.logo,
      item.company)
    + '<span class="company-name">' + esc(item.company) + '</span>'
    + (item.verified ? '<span class="verified">✓ Verificada</span>' : "")
    + '<time class="case-date">' + esc(item.when ||
      formatDate(item.date)) + '</time></div>'
    + '<h3>' + esc(item.title) + '</h3><p class="case-description">' + esc(item.description) + '</p>'
    + '<div class="case-meta"><span class="chip">' + esc(item.category) + '</span>'
    + (item.sector ? '<span class="chip sector-chip">' + esc(item.sector) + '</span>' : "")
    + (item.region ? '<span class="chip region">⌖ ' + esc(item.region) + '</span>' : "")
    + statusHtml(item.status) + '</div><div class="case-actions"><small>Publicado em '
    + formatDate(item.date) + (item.responseTime ? ' · resolvido em ' + esc(item.responseTime) : "")
    + '</small>' + action + '</div></div>' + response + '</article>';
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
function previewLogo(inputId,
  previewId) {
  const input = document.getElementById(inputId),
    box = document.getElementById(previewId),
    file = input.files[0];
  box.innerHTML = "";
  box.hidden = true;
  if (!file) return;
  if (!["image/png",
    "image/jpeg",
    "image/webp"].includes(file.type) ||
    file.size > 3 * 1024 * 1024) {
    input.value = "";
    notify("Use PNG, JPG ou WebP com até 3 MB.");
    return
  }
  box.innerHTML = '<img src="' + URL.createObjectURL(file) + '" alt=""><span>Logo selecionado</span><button type="button" data-remove-logo="' + inputId + '">Remover</button>';
  box.hidden = false
}
function resetLogo(inputId,
  previewId) {
  document.getElementById(inputId).value = "";
  const box = document.getElementById(previewId);
  box.innerHTML = "";
  box.hidden = true
}
function formatCnpj(value) {
  let n = value.replace(/\D/g,
    "").slice(0,
      14);
  n = n.replace(/^(\d{2})(\d)/,
    "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/,
      "$1.$2.$3").replace(/\.(\d{3})(\d)/,
        ".$1/$2").replace(/(\d{4})(\d)/,
          "$1-$2");
  return n
}
function setupCnpj() {
  document.querySelectorAll("[data-cnpj]").forEach(input =>
    input.addEventListener("input",
      () => {
        input.value = formatCnpj(input.value);
        input.setCustomValidity("")
      }))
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
  document.querySelectorAll("[data-login]").forEach(button =>
    button.addEventListener("click",
      () => {
        const dialog = document.querySelector(".login-dialog"),
          heading = document.getElementById("accessDialogTitle");
        if (heading) heading.textContent = button.dataset.login === "signup" ? "Criar conta no Bate e Volta" : "Entrar no Bate e Volta";
        dialog.showModal()
      }));
  document.querySelectorAll("[data-company-search]").forEach(form =>
    form.addEventListener("submit",
      e => {
        const term = form.elements.termo.value.trim();
        if (!term) return;
        e.preventDefault();
        location.href = "buscar-solucoes.html?termo=" + encodeURIComponent(term)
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
      location.href = "reclamacoes.html?assunto=" + encodeURIComponent(form.elements.assunto.value.trim())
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
  const params = new URLSearchParams(location.search);
  if (params.get("assunto")) form.elements.title.value = params.get("assunto");
  const sectorField = form.elements.sector;
  const categoryField = form.elements.category;
  const feedback = document.querySelector("[data-sector-feedback]");
  document.querySelectorAll("[data-problem-category]").forEach((button) => {
    button.addEventListener("click",
      () => {
        sectorField.value = button.dataset.sector;
        categoryField.value = button.dataset.problemCategory;
        document.querySelectorAll("[data-problem-category]").forEach((option) => {
          const selected = option === button;
          option.classList.toggle("selected",
            selected);
          option.setAttribute("aria-pressed",
            String(selected));
        });
        feedback.textContent = "Setor selecionado: " + sectorField.value
          + " · Categoria do problema: " + categoryField.value + ".";
      });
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
      if (!invalid) showStep(1);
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
        const image = await compressLogo(logo.files[0]);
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
        location.href = "minhas-publicacoes.html?novo=1";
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
  empty.querySelector("[data-publish-from-search]").href = "reclamacoes.html?assunto=" + encodeURIComponent(marketTerm);
  document.querySelector("[data-result-count]").textContent = found.length
}
function initMine() {
  if (document.body.dataset.page !== "mine") return;
  document.querySelectorAll("[data-mine-filter]").forEach(button =>
    button.addEventListener("click",
      () => {
        mineFilter = button.dataset.mineFilter;
        document.querySelectorAll("[data-mine-filter]").forEach(x =>
          x.classList.toggle("active",
            x === button));
        renderMine()
      }));
  renderMine();
  if (new URLSearchParams(location.search).has("novo")) notify("Seu problema foi publicado e está Não resolvido.")
}
function renderMine() {
  const host = document.querySelector("[data-my-cases]");
  if (!host) return;
  const list = cases.filter(x =>
    x.mine &&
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
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        const values = new FormData(form),
          image = await compressLogo(form.elements.logo.files[0]),
          record = cases.find(x =>
            x.id === document.getElementById("offerCaseId").value);
        record.offer = {
          supplier: String(values.get("supplier")).trim(),
          cnpj: String(values.get("cnpj")).replace(/\D/g,
            ""),
          service: String(values.get("service")),
          region: String(values.get("region")).trim(),
          contact: String(values.get("contact")).trim(),
          proposal: String(values.get("proposal")).trim(),
          logo: image
        };
        record.status = "progress";
        saveCases();
        form.reset();
        resetLogo("supplierLogo",
          "supplierLogoPreview");
        form.closest("dialog").close();
        renderMarket();
        notify("Proposta enviada. Status atualizado para Em resolução.")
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
    if (record.offer) {
      const supplier = add(record.offer.supplier,
        record.offer.service ||
        "Soluções");
      if (supplier) {
        supplier.proposalCount++;
        if (record.offer.logo) supplier.logo = record.offer.logo
      }
    }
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
    item.name) + '<div><strong>' + esc(item.name) + '</strong>' + (item.verified ? '<span class="verified">✓ Verificada</span>' : '') + '<small>' + esc(categoryText) + '</small></div></div><div class="company-directory-metrics"><span><strong>' + item.problemCount + '</strong><small>problemas</small></span><span><strong>' + item.resolvedCount + '</strong><small>resolvidos</small></span></div>' + rating + '<a class="company-directory-link" href="buscar-solucoes.html?empresa=' + encodeURIComponent(item.name) + '">Ver desafios <span aria-hidden="true">→</span></a></article>'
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
  document.addEventListener("click",
    e => {
      const button = e.target.closest("[data-resolve]");
      if (!button) return;
      const record = cases.find(x =>
        x.id === button.dataset.resolve);
      record.status = "resolved";
      record.responseTime = "agora";
      saveCases();
      renderMine();
      notify("Problema marcado como Resolvido.")
    })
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
