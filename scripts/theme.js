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

  /* Conecta cada botão do cabeçalho ao alternador de tema. */
  function connectThemeButtons() {
    const buttons = document.querySelectorAll("[data-theme-toggle]");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const currentTheme = rootElement.dataset.theme || "light";
        const nextTheme = currentTheme === "dark" ? "light" : "dark";

        applyTheme(nextTheme, true);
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

    applyTheme(theme);
  }

  /* Mantém o tema claro como padrão, sem ativá-lo pela configuração do sistema. */
  const initialTheme = readSavedTheme() || "light";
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
