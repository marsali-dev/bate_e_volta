/* Anima apenas respostas a ações explícitas, sem observar a rolagem. */
(() => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  function animate(element) {
    if (!element || reduceMotion.matches || !element.animate) return;

    element.animate(
      [
        { opacity: 0.94 },
        { opacity: 1 },
      ],
      {
        duration: 150,
        easing: "ease-out",
      },
    );
  }

  function animateActionResult(button) {
    if (button.matches("[data-home-category]")) {
      animate(document.querySelector("[data-home-cases]"));
      return;
    }

    if (button.matches("[data-category]")) {
      animate(document.querySelector("[data-market-cases]"));
      return;
    }

    if (button.matches("[data-mine-filter], [data-resolve]")) {
      animate(document.querySelector("[data-my-cases]"));
      return;
    }

    if (button.matches("[data-directory-category]")) {
      animate(document.querySelector("[data-company-directory]"));
      return;
    }

    if (button.matches("[data-next-step], [data-previous-step]")) {
      animate(document.querySelector(".wizard-step:not([hidden])"));
      return;
    }

    if (button.matches("[data-offer]")) {
      animate(document.querySelector(".offer-dialog .modal-form"));
      return;
    }

    if (button.matches("[data-login]")) {
      animate(document.querySelector(".login-dialog .modal-form"));
    }
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(
      "[data-home-category], [data-category], [data-mine-filter], " +
      "[data-directory-category], [data-next-step], [data-previous-step], " +
      "[data-offer], [data-resolve], [data-login]",
    );
    if (button) animateActionResult(button);
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "marketSearchForm") {
      animate(document.querySelector("[data-market-cases]"));
    }
    if (event.target.id === "companyCatalogSearch") {
      animate(document.querySelector("[data-company-directory]"));
    }
  });
})();
