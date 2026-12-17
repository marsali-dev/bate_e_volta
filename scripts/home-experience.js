"use strict";

/* Atualiza a sequência visual da página inicial conforme a rolagem. */
(function initializeHomeJourney() {
  const journey = document.querySelector("[data-journey]");
  if (!journey) return;

  const panel = journey.querySelector(".journey-panel");
  const steps = Array.from(journey.querySelectorAll(".journey-step"));
  if (!panel || steps.length < 2) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  const mobileLayout = window.matchMedia("(max-width: 760px)");
  const stickyTop = 88;

  let framePending = false;
  let nearJourney = true;
  let currentStep = -1;
  let observer = null;

  /* Limita o valor da barra ao intervalo entre início e fim. */
  function clampProgress(value) {
    return Math.max(0, Math.min(1, value));
  }

  /* No computador, o progresso acompanha a seção fixa durante a rolagem. */
  function getDesktopProgress() {
    const section = journey.getBoundingClientRect();
    const travel = journey.offsetHeight - panel.offsetHeight;
    if (travel <= 0) return 0;

    return clampProgress((stickyTop - section.top) / travel);
  }

  /* No celular, a linha acompanha as etapas visíveis na tela. */
  function getMobileProgress() {
    const first = steps[0].getBoundingClientRect();
    const last = steps[steps.length - 1].getBoundingClientRect();
    const marker = window.innerHeight * 0.55;
    const distance = last.top - first.top;
    if (distance <= 0) return 0;

    return clampProgress((marker - first.top) / distance);
  }

  /* Atualiza apenas a etapa que mudou e o preenchimento da linha. */
  function renderJourney() {
    framePending = false;
    if (!nearJourney || reducedMotion.matches) return;

    const progress = mobileLayout.matches
      ? getMobileProgress()
      : getDesktopProgress();
    const nextStep = Math.min(
      steps.length - 1,
      Math.floor(progress * (steps.length - 1) + 0.5),
    );

    journey.style.setProperty("--journey-progress", String(progress));

    if (nextStep === currentStep) return;
    currentStep = nextStep;

    steps.forEach((step, index) => {
      step.classList.toggle("is-reached", index <= currentStep);
      step.classList.toggle("is-current", index === currentStep);
    });
  }

  /* Agrupa eventos de rolagem em uma atualização por quadro. */
  function scheduleJourneyUpdate() {
    if (framePending || !nearJourney || reducedMotion.matches) return;

    framePending = true;
    window.requestAnimationFrame(renderJourney);
  }

  /* Desliga a seção fixa quando a pessoa prefere movimento reduzido. */
  function updateMotionPreference() {
    journey.classList.toggle("journey-ready", !reducedMotion.matches);

    if (reducedMotion.matches) {
      journey.style.removeProperty("--journey-progress");
      steps.forEach((step) => {
        step.classList.remove("is-reached", "is-current");
      });
      currentStep = -1;
      return;
    }

    scheduleJourneyUpdate();
  }

  /* Evita cálculos enquanto a seção está longe da área visível. */
  function observeJourney() {
    if (!("IntersectionObserver" in window)) return;

    observer = new IntersectionObserver((entries) => {
      nearJourney = entries[0].isIntersecting;
      if (nearJourney) scheduleJourneyUpdate();
    }, { rootMargin: "150px 0px" });

    observer.observe(journey);
  }

  window.addEventListener("scroll", scheduleJourneyUpdate, { passive: true });
  window.addEventListener("resize", scheduleJourneyUpdate, { passive: true });
  reducedMotion.addEventListener("change", updateMotionPreference);

  observeJourney();
  updateMotionPreference();
})();
