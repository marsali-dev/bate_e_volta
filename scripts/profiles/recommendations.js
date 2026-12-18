"use strict";

/* Recomendações locais por área e palavras-chave, com filtros explícitos. */
(function (root) {
  function recommend(publications, profile, filters = {}) {
    if (!profile) return [];
    const norm = root.ProfileCore.normalize;
    const interests = [...(profile.sectors || []), ...(profile.specialties || []),
      ...(profile.services || []), ...(profile.keywords || [])].map(norm).filter(Boolean);
    return publications.flatMap(record => {
      if (record.status === "resolved" || root.ProfileCore.matches(profile, record.company, record.cnpj)) return [];
      if (filters.status && record.status !== filters.status) return [];
      if (filters.category && norm(record.category) !== norm(filters.category)) return [];
      if (filters.region && !norm(record.region).includes(norm(filters.region))) return [];
      const area = norm([record.category, record.sector].join(" "));
      const text = norm([record.title, record.description].join(" "));
      const reason = interests.find(interest => area.includes(interest) || text.includes(interest)
        || interest.split(/\s+/).filter(word => word.length > 3).some(word => area.includes(word)))
        || (profile.region && norm(record.region).includes(norm(profile.region)) ? profile.region : "");
      if (!reason) return [];
      if (profile.region && record.region && !norm(record.region).includes(norm(profile.region))) return [];
      return [{ record, reason }];
    });
  }

  const api = { recommend };
  root.ProfileRecommendations = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
