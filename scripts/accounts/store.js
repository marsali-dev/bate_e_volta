/* Conta local do protótipo. A autenticação de produção exige um servidor. */
(function createAccountStore(root) {
  "use strict";

  const ACCOUNTS_KEY = "bate-volta-accounts-v1";
  const SESSION_KEY = "bate-volta-account-session-v1";
  const ITERATIONS = 150000;
  // Identidade exclusiva da beta, sem senha ou cadastro em contas reais.
  const DEMO_ACCOUNT = Object.freeze({
    id: "beta-central-demo",
    name: "Empresa de teste",
    cnpj: "00000000000000",
    logo: "",
    demo: true,
  });

  /* Normaliza os dados usados nas buscas e na apresentação. */
  function digits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function formatCnpj(value) {
    return digits(value).slice(0, 14)
      .replace(/^(\d{2})(\d)/, "$1.$2")
      .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1/$2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }

  function readAccounts() {
    try {
      return JSON.parse(root.localStorage.getItem(ACCOUNTS_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function toHex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  }

  /* A senha nunca é salva em texto simples, mesmo no protótipo local. */
  async function derivePassword(password, salt) {
    if (!root.crypto?.subtle) {
      throw new Error("Abra o site pelo servidor local para usar a conta.");
    }
    const encoder = new TextEncoder();
    const key = await root.crypto.subtle.importKey(
      "raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]
    );
    const bits = await root.crypto.subtle.deriveBits({
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: ITERATIONS,
      hash: "SHA-256"
    }, key, 256);
    return toHex(new Uint8Array(bits));
  }

  function publicAccount(account) {
    if (!account) return null;
    return {
      id: account.id,
      name: account.name,
      cnpj: account.cnpj,
      logo: account.logo || ""
    };
  }

  /* Abre uma sessão demonstrativa sem criar uma conta permanente. */
  function startDemo() {
    startSession(DEMO_ACCOUNT.id);
    return { ...DEMO_ACCOUNT };
  }

  function startSession(id) {
    root.sessionStorage.setItem(SESSION_KEY, id);
  }

  async function register(details) {
    const name = String(details.name || "").trim();
    const cnpj = digits(details.cnpj);
    const email = String(details.email || "").trim().toLowerCase();
    const password = String(details.password || "");
    if (!name || cnpj.length !== 14 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Informe o nome, o CNPJ com 14 números e um e-mail válido.");
    }
    if (cnpj === DEMO_ACCOUNT.cnpj) throw new Error("Informe um CNPJ válido.");
    if (password.length < 8) throw new Error("Use uma senha com pelo menos 8 caracteres.");
    const accounts = readAccounts();
    if (accounts.some(item => item.email === email || item.cnpj === cnpj)) {
      throw new Error("Já existe uma conta local com esse e-mail ou CNPJ.");
    }
    if (!root.crypto?.getRandomValues) {
      throw new Error("Abra o site pelo servidor local para usar a conta.");
    }
    const salt = toHex(root.crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash = await derivePassword(password, salt);
    const account = {
      id: toHex(root.crypto.getRandomValues(new Uint8Array(16))),
      name, cnpj, email, salt, passwordHash,
      logo: details.logo || ""
    };
    accounts.push(account);
    root.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    startSession(account.id);
    // Cria o perfil imediatamente, sem exigir personalização no cadastro.
    try { root.CompanyProfiles?.ensure(publicAccount(account)); } catch { /* Migra no próximo acesso. */ }
    return publicAccount(account);
  }

  async function login(email, password) {
    const normalized = String(email || "").trim().toLowerCase();
    const account = readAccounts().find(item => item.email === normalized);
    if (!account || await derivePassword(password, account.salt) !== account.passwordHash) {
      throw new Error("E-mail ou senha incorretos.");
    }
    startSession(account.id);
    try { root.CompanyProfiles?.ensure(publicAccount(account)); } catch { /* Migra no próximo acesso. */ }
    return publicAccount(account);
  }

  function current() {
    try {
      const id = root.sessionStorage.getItem(SESSION_KEY);
      if (id === DEMO_ACCOUNT.id) return { ...DEMO_ACCOUNT };
      return publicAccount(readAccounts().find(item => item.id === id));
    } catch {
      return null;
    }
  }

  function logout() {
    root.sessionStorage.removeItem(SESSION_KEY);
  }

  root.BateVoltaAccount = { register, login, current, logout, formatCnpj, startDemo };
})(globalThis);
