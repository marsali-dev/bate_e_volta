"use strict";

/* Sugestões locais. As empresas podem ajustar o texto antes de assinar. */
(function initializeContractTerms(root) {
  const defaults = {
    approval: "A contratante conferirá as entregas conforme o escopo e comunicará os ajustes necessários à prestadora.",
    cancellation: "A parte que desejar encerrar o contrato deverá comunicar a outra. Os valores e consequências serão apurados conforme o trabalho realizado, o acordo e a legislação aplicável.",
  };

  function clauses(extras = {}) {
    const items = [];
    if (extras.confidentiality) {
      items.push("As empresas manterão em sigilo as informações não públicas recebidas para executar o serviço, salvo autorização ou obrigação legal.");
    }
    if (extras.liability) {
      items.push("Cada empresa responderá pelos danos que causar em decorrência do descumprimento de suas obrigações, conforme a legislação aplicável.");
    }
    if (extras.latePayment) {
      items.push("Em caso de atraso no pagamento, serão aplicados os encargos previstos no acordo e na legislação aplicável. Eventuais condições específicas devem ser registradas por escrito.");
    }
    if (extras.intellectualProperty === "license") {
      items.push("Licença de uso das entregas. "
        + (extras.ipDetails || "[Definir formas de uso, prazo e território.]"));
    }
    if (extras.intellectualProperty === "transfer") {
      items.push("Cessão de direitos sobre as entregas. "
        + (extras.ipDetails || "[Definir direitos, prazo, território e condições.]"));
    }
    if (extras.forum) {
      items.push(`As empresas indicam o foro de ${extras.forum} para conflitos, observadas as regras legais de competência.`);
    }
    return items;
  }

  const api = { defaults, clauses };
  root.ContractTerms = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
