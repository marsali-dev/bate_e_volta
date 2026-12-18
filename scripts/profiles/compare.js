"use strict";

/* Compara propostas sem selecionar automaticamente uma empresa. */
(function (root) {
  function rows(publication, index, currentAccount, contracts = {}) {
    const canRead = root.ProfileCore.matches(currentAccount, publication.company, publication.cnpj);
    return root.ProposalStore.list(publication).slice(0, 3).map(offer => {
      const company = index.find(offer.supplier, offer.cnpj);
      const id = root.ProposalStore.conversationId(publication.id, offer.id);
      const contract = canRead ? contracts[id] : null;
      const history = root.ProfileInsights.publicServices(company,
        company && root.CompanyProfiles.get(company.id)).filter(service => service.category === publication.category);
      return { offer, id, company, history, valueCents: offer.valueCents ?? contract?.data?.valueCents ?? null,
        deadline: offer.deadline || contract?.data?.deadline || null };
    });
  }

  root.ProfileCompare = { rows };
  if (typeof module !== "undefined" && module.exports) module.exports = root.ProfileCompare;
  if (typeof document === "undefined") return;

  function money(cents) {
    return Number.isSafeInteger(cents) ? (cents / 100).toLocaleString("pt-BR", {
      style: "currency", currency: "BRL",
    }) : "A combinar";
  }

  function open(id) {
    const publication = root.BateVoltaData.getCases().find(item => item.id === id);
    if (!publication) return;
    const escape = root.ProfileLinks.escape;
    let contracts = {};
    try { contracts = JSON.parse(localStorage.getItem("bate-volta-contracts-v1") || "{}"); }
    catch { /* Sem contrato, as condições continuam a combinar. */ }
    const entries = rows(publication, root.ProfileInsights.index(), root.BateVoltaAccount?.current(), contracts);
    let dialog = document.querySelector("[data-comparison-dialog]");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.dataset.comparisonDialog = "";
      dialog.className = "profile-dialog";
      document.body.append(dialog);
    }
    dialog.innerHTML = '<div class="profile-dialog-head"><h2>Comparar propostas</h2>' +
      '<button type="button" data-close-comparison>Fechar</button></div>' +
      '<p>Condições atuais e histórico autorizado de serviços semelhantes.</p><div class="profile-compare-grid">' +
      entries.map(row => {
        const reputation = row.company?.reputation;
        const chat = new URL("pages/conversas.html", root.ProfileLinks.site);
        chat.searchParams.set("id", row.id);
        chat.searchParams.set("perfil", "publicador");
        const logo = row.offer.logo || row.company?.logo;
        return '<article class="profile-mini-card">' + (logo ? '<img class="profile-compare-logo" alt="" src="' +
          escape(logo) + '" loading="lazy">' : "") + '<h3>' + escape(row.offer.supplier) + '</h3>' +
          '<p><strong>Proposta atual</strong></p><p>Valor: ' + money(row.valueCents) + '</p><p>Prazo: ' +
          escape(row.deadline || "A combinar") + '</p><p>Reputação: ' +
          (reputation?.count ? reputation.average.toFixed(1).replace(".", ",") + " / 5 · " + reputation.count + " avaliações" : "Sem avaliações") +
          '</p><p><strong>Histórico semelhante</strong></p>' + (row.history.length ? row.history.map(service =>
            '<p>' + escape(service.title) + ' · ' + (service.valueCents === null ? "Valor confidencial" : money(service.valueCents)) +
            ' · ' + (service.days === null ? "Tempo não informado" : service.days + " dias") + '</p>').join("")
            : '<p>Sem histórico autorizado.</p>') +
          '<div class="profile-actions"><a href="' + escape(root.ProfileLinks.url(row.offer.supplier, row.offer.cnpj)) +
          '">Ver perfil</a><a href="' + escape(chat.href) + '">Abrir bate-papo</a></div></article>';
      }).join("") + '</div>';
    dialog.showModal();
  }

  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-compare-proposals]");
    if (trigger) open(trigger.dataset.compareProposals);
    if (event.target.closest("[data-close-comparison]")) document.querySelector("[data-comparison-dialog]")?.close();
  });
})(globalThis);
