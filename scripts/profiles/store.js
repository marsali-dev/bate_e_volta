"use strict";

/* Preferências públicas opcionais, separadas dos dados privados da conta. */
(function (root) {
  const key = "bate-volta-company-profiles-v1";
  const banners = ["ondas", "grade", "tracos"];

  function read() {
    try {
      const data = JSON.parse(root.localStorage.getItem(key) || "{}");
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch { return {}; }
  }

  function write(data) {
    root.localStorage.setItem(key, JSON.stringify(data));
    if (typeof document !== "undefined") {
      document.dispatchEvent(new CustomEvent("batevolta:profiles-updated"));
    }
  }

  function ensure(account) {
    if (!account?.name) return null;
    const id = root.ProfileCore.identity(account.name, account.cnpj);
    const profiles = read();
    if (!profiles[id]) {
      profiles[id] = {
        id, name: account.name, logo: account.logo || "", banner: "ondas",
        description: "", sectors: [], specialties: [], services: [], keywords: [], region: "",
        estimatedDays: null,
        disclosures: {}, opportunities: false,
      };
      write(profiles);
    }
    return profiles[id];
  }

  function get(id) { return read()[id] || null; }

  /* Somente a conta conectada pode editar suas preferências nesta beta local. */
  function save(account, changes) {
    const current = root.BateVoltaAccount?.current();
    if (!current || current.id !== account?.id) throw new Error("Entre na conta da empresa.");
    const publicText = [changes.description, ...(changes.sectors || []), ...(changes.specialties || []),
      ...(changes.services || []), ...(changes.keywords || []), changes.region].join(" ");
    if (root.ChatSafety?.containsContact(publicText)) {
      throw new Error("Retire contatos e links externos das informações públicas do perfil.");
    }
    const profile = ensure(current);
    const estimatedDays = root.ProfileCore.estimatedDays(changes.estimatedDays);
    if (changes.estimatedDays != null && changes.estimatedDays !== "" && estimatedDays === null) {
      throw new Error("Informe um prazo de 1 a 365 dias ou deixe o campo vazio.");
    }
    const profiles = read();
    const list = value => (Array.isArray(value) ? value : [])
      .map(item => String(item).trim().slice(0, 60)).filter(Boolean).slice(0, 15);
    profiles[profile.id] = {
      ...profile,
      banner: banners.includes(changes.banner) ? changes.banner : "ondas",
      description: String(changes.description || "").trim().slice(0, 500),
      sectors: list(changes.sectors), specialties: list(changes.specialties),
      services: list(changes.services), keywords: list(changes.keywords),
      region: String(changes.region || "").trim().slice(0, 80),
      estimatedDays,
      opportunities: Boolean(changes.opportunities),
    };
    write(profiles);
    return profiles[profile.id];
  }

  /* A divulgação é individual e começa desativada. */
  function discloseMany(account, choices) {
    const current = root.BateVoltaAccount?.current();
    if (!current || current.id !== account?.id) throw new Error("Entre na conta da empresa.");
    const profile = ensure(current);
    const company = root.ProfileInsights?.index().companies.get(profile.id);
    const allowed = new Set((company?.services || []).map(service => service.id));
    if (choices.some(choice => !allowed.has(choice.id))) throw new Error("Serviço não encontrado para esta empresa.");
    const profiles = read();
    choices.forEach(({ id, service, price, time }) => {
      profiles[profile.id].disclosures[id] = {
        service: Boolean(service),
        price: Boolean(service && price),
        time: Boolean(service && time),
      };
    });
    write(profiles);
  }

  /* Marca oportunidades notificadas por empresa, sem temporizadores. */
  function unseen(accountId, ids) {
    const seenKey = key + "-seen-" + accountId;
    let seen;
    try { seen = new Set(JSON.parse(root.localStorage.getItem(seenKey) || "[]")); }
    catch { seen = new Set(); }
    const fresh = ids.filter(id => !seen.has(id));
    if (fresh.length) {
      ids.forEach(id => seen.add(id));
      root.localStorage.setItem(seenKey, JSON.stringify([...seen].slice(-2000)));
    }
    return fresh;
  }

  const api = { key, banners, read, get, ensure, save, discloseMany, unseen };
  root.CompanyProfiles = api;
})(globalThis);
