"use strict";

/* Reúne apenas serviços concluídos e avaliações válidas da beta local. */
(function (root) {
  let previousCases;
  let cached;

  function invalidate() { previousCases = null; cached = null; }

  function build(publications, profiles = {}, contracts = {}, examples = []) {
    const companies = new Map();
    const names = new Map();

    function register(name, cnpj, logo, sector) {
      if (!name) return null;
      let id = root.ProfileCore.identity(name, cnpj);
      const key = root.ProfileCore.normalize(name);
      const candidates = names.get(key);
      if (id.startsWith("nome:") && candidates?.size === 1) id = [...candidates][0];
      if (!companies.has(id)) {
        companies.set(id, { id, name, cnpj: id.startsWith("cnpj:") ? id.slice(5) : "",
          logo: logo || "", sectors: new Set(), reviews: [], services: [] });
      }
      const company = companies.get(id);
      if (logo) company.logo = logo;
      if (sector) company.sectors.add(sector);
      if (!names.has(key)) names.set(key, new Set());
      names.get(key).add(id);
      return company;
    }

    Object.values(profiles).forEach(profile => register(profile.name, profile.id.startsWith("cnpj:")
      ? profile.id.slice(5) : "", profile.logo));
    // Registra primeiro os CNPJs para associar registros antigos sem identificador.
    publications.forEach(record => {
      if (record.cnpj) register(record.company, record.cnpj, record.logo, record.sector);
      root.ProposalStore.list(record).forEach(offer => {
        if (offer.cnpj) register(offer.supplier, offer.cnpj, offer.logo, offer.service);
      });
    });
    publications.forEach(record => {
      register(record.company, record.cnpj, record.logo, record.sector);
      root.ProposalStore.list(record).forEach(offer =>
        register(offer.supplier, offer.cnpj, offer.logo, offer.service));
    });
    examples.forEach(example => register(example.name, "", example.logo));

    function find(name, cnpj) {
      const exact = companies.get(root.ProfileCore.identity(name, cnpj));
      if (exact) return exact;
      const candidates = names.get(root.ProfileCore.normalize(name));
      return candidates?.size === 1 ? companies.get([...candidates][0]) : null;
    }

    publications.forEach(record => {
      const completion = record.completion;
      if (record.status !== "resolved" || !completion) return;
      const offer = root.ProposalStore.list(record).find(item => item.id === completion.offerId);
      if (!offer) return;
      const publisher = find(record.company, record.cnpj);
      const provider = find(offer.supplier, offer.cnpj);
      const conversation = root.ProposalStore.conversationId(record.id, offer.id);
      const savedContract = contracts[conversation];
      const contract = savedContract?.status === "closed" ? savedContract : null;
      const demo = root.ProfileDemo?.publications.some(item => item.id === record.id)
        ? record.demoService : null;
      const service = {
        id: conversation, category: record.category || "", title: record.title || "Serviço",
        description: offer.proposal || "", completedAt: completion.completedAt || null,
        deadline: contract?.data?.deadline || demo?.deadline || null,
        days: root.ProfileCore.elapsedDays(completion.startedAt, completion.completedAt),
        valueCents: Number.isSafeInteger(contract?.data?.valueCents) ? contract.data.valueCents : demo?.valueCents ?? null,
        demoPublicPrice: Boolean(demo),
        demoPublicTime: Boolean(demo),
        customerId: publisher?.id, example: /^s\d+$/.test(record.id),
      };
      if (provider) provider.services.push(service);
      [[publisher, "proponente"], [provider, "publicador"]].forEach(([recipient, role]) => {
        const review = completion.reviews?.[role];
        if (!recipient || !review || !Number.isInteger(review.rating)
          || review.rating < 0 || review.rating > 5) return;
        recipient.reviews.push({ rating: review.rating, comment: review.comment || "",
          createdAt: review.createdAt || null, example: service.example });
        if (role === "publicador") service.rating = review.rating;
      });
    });
    companies.forEach(company => {
      company.services.sort((a, b) => (Date.parse(b.completedAt) || 0) - (Date.parse(a.completedAt) || 0));
      company.reputation = root.ProfileCore.reputation(company.reviews);
      company.customers = new Set(company.services.map(service => service.customerId).filter(Boolean)).size;
      const days = company.services.map(service => service.days).filter(day => day !== null);
      company.averageDays = days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length * 10) / 10 : null;
    });
    return { companies, find };
  }

  /* Recalcula apenas quando a coleção ou os dados locais mudam. */
  function index() {
    const cases = root.BateVoltaData?.getCases() || [];
    if (cached && cases === previousCases) return cached;
    let contracts = {};
    try { contracts = JSON.parse(root.localStorage.getItem("bate-volta-contracts-v1") || "{}"); }
    catch { /* Contratos indisponíveis não impedem a leitura do perfil. */ }
    cached = build(cases, root.CompanyProfiles.read(), contracts, root.BateVoltaData?.getDemoCompanies?.() || []);
    previousCases = cases;
    return cached;
  }

  /* Só retorna detalhes autorizados ou exemplos fictícios identificados. */
  function publicServices(company, profile) {
    if (!company) return [];
    return company.services.filter(service => service.example || profile?.disclosures?.[service.id]?.service)
      .map(service => {
        const disclosure = profile?.disclosures?.[service.id];
        const showPrice = service.demoPublicPrice || disclosure?.price;
        const showTime = service.demoPublicTime || disclosure?.time;
        const { valueCents, days, deadline, customerId, demoPublicPrice, demoPublicTime, ...safe } = service;
        return {
          ...safe,
          valueCents: showPrice ? valueCents : null,
          days: showTime ? days : null,
          deadline: showTime ? deadline : null,
        };
      });
  }

  const api = { build, index, invalidate, publicServices };
  root.ProfileInsights = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    document.addEventListener("batevolta:profiles-updated", invalidate);
    document.addEventListener("batevolta:cases-updated", invalidate);
    root.addEventListener("storage", invalidate);
  }
})(globalThis);
