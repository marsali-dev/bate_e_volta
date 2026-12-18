"use strict";

/* Regras de segurança da beta. O histórico guarda apenas contagens e datas. */
(function initializeChatSafety(root) {
  const storageKey = "bate-volta-chat-safety-v1";
  const hour = 60 * 60 * 1000;

  function normalize(value) {
    return String(value || "").normalize("NFKD")
      .replace(/[\u0300-\u036f\u200b-\u200d\ufeff]/g, "")
      .toLowerCase();
  }

  /* Preserva CNPJ, datas e valores enquanto procura números de contato. */
  function containsPhone(text) {
    let cleaned = text
      .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, " ")
      .replace(/\b\d{2}[\/.\-]\d{2}[\/.\-]\d{4}\b/g, " ")
      .replace(/\b\d{4}-\d{2}-\d{2}\b/g, " ")
      .replace(/r\$\s*[\d.,]+/g, " ")
      .replace(/\b\d{14}\b/g, (value) => validCnpj(value) ? " " : value);
    const numbers = cleaned.match(/\+?\d(?:[\s().+\-]*\d){7,14}/g) || [];
    return numbers.some((value) => {
      const count = value.replace(/\D/g, "").length;
      return count >= 8 && count <= 15;
    });
  }

  function validCnpj(value) {
    if (!/^\d{14}$/.test(value) || /^(\d)\1+$/.test(value)) return false;
    function digit(base, weights) {
      const sum = [...base].reduce((total, number, index) => total + Number(number) * weights[index], 0);
      const remainder = sum % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    }
    const first = digit(value.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const second = digit(value.slice(0, 12) + first, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return value.endsWith(String(first) + second);
  }

  function spelledDigits(text) {
    const digits = {
      zero: "0", um: "1", uma: "1", dois: "2", duas: "2", tres: "3",
      quatro: "4", cinco: "5", seis: "6", sete: "7", oito: "8", nove: "9",
    };
    const converted = text.replace(/\b\w+\b/g, (word) => digits[word] || word);
    return /\b\d(?:[\s,.-]+\d){7,14}\b/.test(converted);
  }

  /* Identifica contatos comuns, incluindo algumas formas escritas por extenso. */
  function containsContact(value) {
    let text = normalize(value);
    text = text.replace(/\s*(?:\[arroba\]|\(arroba\)|\barroba\b|\[at\])\s*/g, "@")
      .replace(/\s*(?:\[ponto\]|\(ponto\)|\bponto\b)\s*/g, ".")
      .replace(/\s*([@.])\s*/g, "$1");

    if (/[a-z0-9._%+-]+\s*@\s*[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) return true;
    if (/(^|[^\w])@[a-z0-9_][a-z0-9_.]{2,}/i.test(text)) return true;
    if (/\b(?:https?:\/\/|www\.)\S+/i.test(text)) return true;
    if (/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com(?:\.br)?|net|org|io|me|br)\b/i.test(text)) return true;
    if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(text)) return true;
    if (/\b(?:rua|avenida|av\.|travessa|alameda)\s+[^\n,;]{3,60}[,\s]+(?:n[ºo°.]?\s*)?\d{1,6}\b/.test(text)) return true;
    if (/\b\d{5}-\d{3}\b/.test(text)) return true;
    if (/\b(?:moro|resido|endereco|me encontre|me ache)\b.{0,35}\b(?:rua|avenida|travessa|alameda)\b/.test(text)) return true;
    if (/\b(?:meu numero|telefone|celular|whatsapp|zap)\b[^\d\n]{0,25}\d(?:[\s().+\-]*\d){3,}/.test(text)) return true;
    if (containsPhone(text)) return true;
    if (spelledDigits(text)) return true;

    const social = "(?:whats(?:app)?|zap|telegram|instagram|insta|linkedin|discord|skype|signal|e-?mail|telefone|celular)";
    const invitation = new RegExp("\\b(?:chama(?:r|me)?|chame|liga(?:r)?|ligue|fale|falar|contato|contate|mande|envie|me encontre)\\b.{0,35}\\b" + social + "\\b", "i");
    const account = new RegExp("\\b" + social + "\\s*[:=]\\s*\\S+", "i");
    return invitation.test(text) || account.test(text);
  }

  function companyKey(record, role) {
    const company = role === "proponente"
      ? { cnpj: record.offer?.cnpj, name: record.offer?.supplier }
      : { cnpj: record.cnpj, name: record.company };
    const cnpj = String(company.cnpj || "").replace(/\D/g, "");
    return cnpj ? "cnpj:" + cnpj : "nome:" + normalize(company.name).trim();
  }

  function isSigned(contract) {
    return contract?.status === "closed" &&
      Boolean(contract.signatures?.publicador && contract.signatures?.proponente);
  }

  /* Regra da plataforma: exige assinatura e quitação integral na simulação. */
  function canShareContacts(contract, payment) {
    const state = payment?.state;
    return Boolean(isSigned(contract) && state && !state.cancelled && !state.dispute &&
      Array.isArray(state.items) && state.items.length &&
      state.items.every((item) => item.amount > 0 && item.paid - item.refunded >= item.amount));
  }

  function contractPayment(caseId, contract) {
    if (!contract?.instanceId || !root.PaymentStore) return null;
    const key = caseId + ":" + contract.instanceId + ":" + contract.revision;
    return root.PaymentStore.get(key);
  }

  function activeBan(entry, now = Date.now()) {
    return Boolean(entry?.permanent || (entry?.until && entry.until > now));
  }

  /* Após cada suspensão, uma nova tentativa aumenta a duração. */
  function registerViolation(entry = {}, now = Date.now()) {
    if (activeBan(entry, now)) return entry;
    const count = (entry.count || 0) + 1;
    return {
      count,
      until: count === 3 ? now + 3 * hour : count === 4 ? now + 5 * 24 * hour : 0,
      permanent: count >= 5,
    };
  }

  function read() {
    const data = JSON.parse(root.localStorage.getItem(storageKey) || "{}");
    return { bans: data.bans || {}, agreements: data.agreements || {} };
  }

  function write(data) {
    root.localStorage.setItem(storageKey, JSON.stringify(data));
  }

  const api = {
    storageKey, containsContact, companyKey, isSigned, canShareContacts, contractPayment,
    activeBan, registerViolation, read, write,
  };
  root.ChatSafety = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
