"use strict";

/*
 * Controle do tema claro e escuro do Bate e Volta.
 * Este arquivo roda antes das folhas de estilo para evitar o clarão inicial.
 */
(function initializeThemeManager() {
  /* Usa uma chave nova e começa no claro quando ainda não há escolha explícita. */
  const THEME_STORAGE_KEY = "bate-volta-theme-v2";
  const VALID_THEMES = ["light", "dark"];
  const rootElement = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let requestedTheme;
  let transitionRunning = false;
  let skipActiveTransition = null;
  let requestedButton = null;

  /* Lê a preferência salva sem quebrar se o navegador bloquear o localStorage. */
  function readSavedTheme() {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      return VALID_THEMES.includes(savedTheme) ? savedTheme : null;
    }
    catch {
      return null;
    }
  }

  /* Mantém o ícone e o nome acessível do botão de acordo com o tema atual. */
  function updateThemeButtons(theme) {
    const isDark = theme === "dark";
    const buttons = document.querySelectorAll("[data-theme-toggle]");

    buttons.forEach((button) => {
      const moonIcon = button.querySelector('[data-theme-icon="moon"]');
      const sunIcon = button.querySelector('[data-theme-icon="sun"]');
      const label = isDark ? "Ativar modo claro" : "Ativar modo escuro";

      // O atributo também funciona nos ícones SVG do cabeçalho.
      if (moonIcon) moonIcon.toggleAttribute("hidden", isDark);
      if (sunIcon) sunIcon.toggleAttribute("hidden", !isDark);

      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", String(isDark));
      button.title = label;
    });
  }

  /* Aplica a escolha à página e, quando pedido, salva para as próximas visitas. */
  function applyTheme(theme, savePreference = false) {
    const nextTheme = VALID_THEMES.includes(theme) ? theme : "light";
    const themeColor = document.querySelector('meta[name="theme-color"]');

    rootElement.dataset.theme = nextTheme;
    rootElement.style.colorScheme = nextTheme;

    if (themeColor) {
      themeColor.content = nextTheme === "dark" ? "#141821" : "#25243B";
    }

    if (savePreference) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      }
      catch {
        /* O tema continua aplicado nesta página mesmo sem armazenamento. */
      }
    }

    updateThemeButtons(nextTheme);
  }

  /* Calcula o raio até o canto mais distante da área visível. */
  function setTransitionOrigin(button) {
    const bounds = button.getBoundingClientRect();
    const x = Math.max(0, Math.min(window.innerWidth, bounds.left + bounds.width / 2));
    const y = Math.max(0, Math.min(window.innerHeight, bounds.top + bounds.height / 2));
    const radius = Math.ceil(Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )) + 2;

    rootElement.style.setProperty("--theme-origin-x", x + "px");
    rootElement.style.setProperty("--theme-origin-y", y + "px");
    rootElement.style.setProperty("--theme-radius", radius + "px");
  }

  /* Alternativa local para navegadores sem View Transitions. */
  function fallbackTransition(theme, commit) {
    return new Promise((resolve) => {
      const layer = document.createElement("div");
      layer.className = "theme-wipe";
      layer.dataset.themeTarget = theme;
      layer.setAttribute("aria-hidden", "true");
      let finished = false;
      let timer;

      function finish() {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        commit();
        layer.remove();
        resolve();
      }

      skipActiveTransition = finish;
      layer.addEventListener("animationend", finish, { once: true });
      document.body.append(layer);
      // Garante a limpeza se a animação for interrompida pelo navegador.
      timer = setTimeout(finish, 650);
    });
  }

  /* A captura do novo tema é revelada a partir do botão. */
  async function animateTheme(theme, button) {
    const commit = () => {
      if (requestedTheme === theme) applyTheme(theme, true);
    };
    if (reducedMotion.matches || !document.body ||
        !window.CSS?.supports("clip-path", "circle(1px at 1px 1px)")) {
      commit();
      return;
    }

    setTransitionOrigin(button);
    if (typeof document.startViewTransition !== "function" ||
        !window.CSS?.supports("selector(::view-transition-new(root))")) {
      await fallbackTransition(theme, commit);
      return;
    }

    rootElement.classList.add("theme-transition-active");
    try {
      const transition = document.startViewTransition(commit);
      skipActiveTransition = () => transition.skipTransition();
      // Uma transição interrompida rejeita ready normalmente.
      transition.ready.catch(() => {});
      await transition.finished;
    } catch {
      rootElement.classList.remove("theme-transition-active");
      await fallbackTransition(theme, commit);
    } finally {
      rootElement.classList.remove("theme-transition-active");
    }
  }

  /* Mantém no máximo uma animação e conserva a última intenção de clique. */
  async function runRequestedTheme() {
    if (transitionRunning || requestedTheme === rootElement.dataset.theme) return;
    transitionRunning = true;
    try {
      await animateTheme(requestedTheme, requestedButton);
    } finally {
      skipActiveTransition = null;
      transitionRunning = false;
      if (requestedTheme !== rootElement.dataset.theme) runRequestedTheme();
    }
  }

  function requestThemeChange(button) {
    requestedButton = button;
    requestedTheme = requestedTheme === "dark" ? "light" : "dark";
    if (transitionRunning) skipActiveTransition?.();
    else runRequestedTheme();
  }

  /* Separa apenas os ícones para que o fundo do botão acompanhe o círculo. */
  function prepareThemeIcon(button) {
    const icons = [...button.querySelectorAll("svg[data-theme-icon]")];
    if (!icons.length || button.querySelector(".theme-icon-wrap")) return;
    const wrapper = document.createElement("span");
    wrapper.className = "theme-icon-wrap";
    wrapper.setAttribute("aria-hidden", "true");
    icons[0].before(wrapper);
    wrapper.append(...icons);
  }

  /* Conecta cada botão do cabeçalho ao alternador de tema. */
  function connectThemeButtons() {
    const buttons = document.querySelectorAll("[data-theme-toggle]");

    buttons.forEach((button) => {
      prepareThemeIcon(button);
      button.addEventListener("click", () => {
        requestThemeChange(button);
      });
    });

    updateThemeButtons(rootElement.dataset.theme || "light");
  }

  /* Reaplica a preferência se o tema for alterado em outra aba do navegador. */
  function syncThemeAcrossTabs(event) {
    if (event.key !== THEME_STORAGE_KEY) return;

    const theme = VALID_THEMES.includes(event.newValue)
      ? event.newValue
      : "light";

    requestedTheme = theme;
    skipActiveTransition?.();
    applyTheme(theme);
  }

  /* Mantém o tema claro como padrão, sem ativá-lo pela configuração do sistema. */
  const initialTheme = readSavedTheme() || "light";
  requestedTheme = initialTheme;
  applyTheme(initialTheme);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", connectThemeButtons, {
      once: true,
    });
  }
  else {
    connectThemeButtons();
  }

  window.addEventListener("storage", syncThemeAcrossTabs);
})();
