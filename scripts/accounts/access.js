/* Interface de cadastro e acesso do protótipo. */
(function initializeAccess() {
  "use strict";

  const store = window.BateVoltaAccount;
  const form = document.getElementById("account-form");
  const title = document.getElementById("account-title");
  const intro = document.getElementById("account-intro");
  const error = document.querySelector(".account-error");
  const overview = document.querySelector(".account-overview");
  const demoAccess = document.querySelector("[data-demo-access]");
  const tabs = document.querySelector(".account-tabs");
  const modeButtons = document.querySelectorAll("[data-account-mode]");
  const security = window.BateVoltaAccountSecurity.initialize(form);
  let mode = "cadastro";

  /* Ajusta os campos obrigatórios para o modo selecionado. */
  function setMode(nextMode) {
    mode = nextMode === "entrar" ? "entrar" : "cadastro";
    const isSignup = mode === "cadastro";
    security.setSignupMode(isSignup);
    tabs.hidden = false;
    form.hidden = false;
    overview.hidden = true;
    demoAccess.hidden = false;
    document.querySelectorAll("[data-signup-fields]").forEach(group => {
      group.hidden = !isSignup;
      group.querySelectorAll("input").forEach(input => {
        input.disabled = !isSignup;
      });
    });
    form.elements.password.autocomplete = isSignup ? "new-password" : "current-password";
    title.textContent = isSignup ? "Crie sua conta" : "Entre na sua conta";
    intro.textContent = isSignup
      ? "Cadastre sua empresa para começar."
      : "Acesse os dados da sua empresa.";
    form.querySelector('[type="submit"]').textContent = isSignup ? "Criar conta" : "Entrar";
    error.hidden = true;
    modeButtons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.accountMode === mode));
    });
    const url = new URL(location.href);
    url.searchParams.set("modo", mode);
    history.replaceState(null, "", url);
  }

  /* Mostra apenas os dados públicos da empresa conectada. */
  function showAccount(account) {
    tabs.hidden = true;
    form.hidden = true;
    overview.hidden = false;
    demoAccess.hidden = true;
    title.textContent = "Minha conta";
    intro.textContent = "Dados da empresa neste navegador.";
    document.querySelector("[data-current-name]").textContent = account.name;
    document.querySelector("[data-current-cnpj]").textContent = store.formatCnpj(account.cnpj);
  }

  /* Reduz o logo opcional antes de armazená-lo no navegador. */
  async function readLogo(file) {
    if (!file) return "";
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)
      || file.size > 3 * 1024 * 1024) {
      throw new Error("Escolha uma imagem PNG, JPG ou WebP de até 3 MB.");
    }
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.85);
    } finally {
      bitmap.close();
    }
  }

  form.elements.cnpj.addEventListener("input", event => {
    event.target.value = store.formatCnpj(event.target.value);
  });
  // O nome do arquivo fica visível sem depender do controle nativo do navegador.
  form.elements.logo.addEventListener("change", () => {
    document.getElementById("account-file-name").textContent =
      form.elements.logo.files[0]?.name || "Nenhuma imagem escolhida";
  });
  modeButtons.forEach(button => {
    button.addEventListener("click", () => setMode(button.dataset.accountMode));
  });
  document.querySelector("[data-logout]").addEventListener("click", () => {
    store.logout();
    form.reset();
    document.getElementById("account-file-name").textContent = "Nenhuma imagem escolhida";
    setMode("entrar");
  });

  /* A sessão de teste não exige e-mail, senha ou criação de conta. */
  document.querySelector("[data-start-demo]").addEventListener("click", () => {
    try {
      store.startDemo();
      location.href = "central-empresa.html";
    }
    catch {
      error.textContent = "Não foi possível abrir a sessão de teste neste navegador.";
      error.hidden = false;
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const data = new FormData(form);
    error.hidden = true;
    submit.disabled = true;
    try {
      if (mode === "cadastro") {
        if (data.get("password") !== data.get("confirm")) {
          throw new Error("As senhas precisam ser iguais.");
        }
        const logo = await readLogo(form.elements.logo.files[0]);
        await store.register({
          name: data.get("name"), cnpj: data.get("cnpj"),
          email: data.get("email"), password: data.get("password"), logo
        });
        const destination = new URLSearchParams(location.search).get("destino");
        location.href = destination === "central" ? "central-empresa.html" : "reclamacoes.html";
      } else {
        await store.login(data.get("email"), data.get("password"));
        // Aceita somente destinos internos conhecidos após o login.
        const destination = new URLSearchParams(location.search).get("destino");
        location.href = destination === "central"
          ? "central-empresa.html"
          : "../index.html";
      }
    } catch (cause) {
      error.textContent = cause.message || "Não foi possível acessar a conta.";
      error.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });

  const requestedMode = new URLSearchParams(location.search).get("modo");
  const account = store.current();
  if (requestedMode === "conta" && account) showAccount(account);
  else setMode(requestedMode);
})();
