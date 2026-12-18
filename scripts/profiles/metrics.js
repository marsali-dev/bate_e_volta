"use strict";

/* Indicadores do perfil. Os ícones são locais e os valores vêm do histórico. */
(function (root) {
  const icons = {
    reviews: '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 9h8M8 12h5"/>',
    services: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
    companies: '<path d="M4 21V5l10-2v18M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2M17 13h1M17 17h1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 15h3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };

  function number(value) {
    return value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  }

  /* Zero estrelas é uma nota válida; ausência de histórico aparece como traço. */
  function render(company, profile) {
    const reputation = company.reputation;
    const estimate = root.ProfileCore.estimatedDays(profile?.estimatedDays);
    const totalStars = reputation.distribution.reduce((sum, count, rating) => sum + count * rating, 0);
    const metrics = [
      ["reviews", number(reputation.count), "Avaliações recebidas",
        reputation.count ? number(totalStars) + " estrelas somadas" : "Sem avaliações"],
      ["services", number(company.services.length), "Serviços concluídos"],
      ["companies", number(company.customers), "Empresas atendidas"],
      ["calendar", estimate === null ? "—" : number(estimate) + " dias", "Prazo estimado",
        estimate === null ? "Não informado" : "Informado pela empresa"],
      ["clock", company.averageDays === null ? "—" : number(company.averageDays) + " dias",
        "Tempo médio de execução", company.averageDays === null ? "Sem histórico de prazo" : "Com base nas conclusões"],
    ];

    return metrics.map(([icon, value, label, detail]) =>
      '<div class="profile-metric"><span class="profile-metric-icon" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24">' + icons[icon] + '</svg></span><strong>' + value +
      '</strong><span>' + label + '</span>' + (detail ? '<small>' + detail + '</small>' : "") + '</div>'
    ).join("");
  }

  root.ProfileMetrics = { render };
})(globalThis);
