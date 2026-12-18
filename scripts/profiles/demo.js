"use strict";

/* Dados fictícios de apresentação. Não criam contas nem contratos reais. */
(function (root) {
  const assets = new URL("../../assets/", document.currentScript.src);
  const profiles = {
    "nome:atlas logistica": {
      banner: "ondas",
      estimatedDays: 5,
      description: "A Atlas Logística atua no planejamento de entregas, gestão de transporte e organização de operações de distribuição.",
      sectors: ["Logística e transporte"],
      specialties: ["Gestão de transportes", "Distribuição", "Roteirização"],
      services: ["Planejamento de entregas", "Revisão de rotas"],
    },
    "nome:arco facilities": {
      banner: "tracos",
      estimatedDays: 6,
      description: "A Arco Facilities organiza serviços de manutenção e apoio operacional para empresas, com foco no acompanhamento das entregas.",
      sectors: ["Administração e serviços"],
      specialties: ["Manutenção predial", "Gestão de chamados", "Apoio operacional"],
      services: ["Planejamento de manutenção", "Organização de chamados"],
    },
  };

  const atlasLogo = new URL("atlas-logistica.svg", assets).href;
  const arcoLogo = new URL("arco-facilities.svg", assets).href;

  /* Cada exemplo tem conclusão, prazo e avaliação próprios. */
  function service(id, provider, logo, customer, title, category, start, end, deadline, cents, rating, comment) {
    return {
      id, company: customer, title, category, status: "resolved", date: start,
      description: "Exemplo fictício de serviço concluído para apresentação do perfil.",
      offer: { supplier: provider, logo, service: category, proposal: title + " com entrega validada." },
      demoService: { valueCents: cents, deadline },
      completion: { offerId: "legacy", startedAt: start, completedAt: end,
        reviews: { publicador: { rating, comment, reviewer: customer, recipient: provider, createdAt: end } } },
    };
  }

  const publications = [
    service("s101", "Atlas Logística", atlasLogo, "Indústria Aurora", "Revisão de rotas de distribuição",
      "Logística", "2026-11-03", "2026-11-08", "2026-11-10", 480000, 5,
      "As rotas foram reorganizadas e a entrega ocorreu antes do prazo."),
    service("s102", "Atlas Logística", atlasLogo, "Comercial Horizonte", "Planejamento de entregas regionais",
      "Logística", "2026-11-12", "2026-11-18", "2026-11-19", 625000, 4,
      "O planejamento foi claro. A comunicação durante a execução pode melhorar."),
    service("s103", "Atlas Logística", atlasLogo, "Brava Embalagens", "Organização do fluxo de cargas",
      "Logística", "2026-12-01", "2026-12-04", "2026-12-05", 315000, 5,
      "A equipe entregou o fluxo revisado e orientou os responsáveis."),
    service("s104", "Arco Facilities", arcoLogo, "Nexo Sistemas", "Organização de chamados de manutenção",
      "Administração", "2026-11-05", "2026-11-09", "2026-11-10", 290000, 5,
      "Os chamados ficaram organizados e a equipe recebeu um fluxo simples."),
    service("s105", "Arco Facilities", arcoLogo, "Oficina Central Peças", "Plano de manutenção preventiva",
      "Administração", "2026-11-20", "2026-11-26", "2026-11-27", 540000, 4,
      "O plano atendeu ao escopo. Os relatórios poderiam ser mais detalhados."),
    service("s106", "Arco Facilities", arcoLogo, "Clube Horizonte", "Revisão da operação predial",
      "Construção", "2026-12-02", "2026-12-06", "2026-12-08", 375000, 5,
      "A revisão foi concluída no prazo e as recomendações ficaram bem organizadas."),
  ];

  root.ProfileDemo = { profiles, publications };
})(globalThis);
