"use strict";

/*
 * Retorno visual e sonoro para ações feitas por botões e links de ação.
 * O som é sintetizado no navegador; nenhum arquivo de áudio é carregado.
 */
(function initializeInteractionFeedback() {
  const CONTROL_SELECTOR = [
    "button",
    'input[type="button"]',
    'input[type="submit"]',
    ".btn",
    ".hub-link",
    ".home-hero-link",
    '[role="button"]',
  ].join(",");

  const FEEDBACK_CLASS = "button-click-feedback";
  const FEEDBACK_DURATION_MS = 190;
  const SOUND_COOLDOWN_MS = 110;

  const feedbackTimers = new WeakMap();
  let audioContext = null;
  let lastSoundTime = -Infinity;

  /* Encontra o controle clicado e ignora itens desabilitados. */
  function findActionControl(target) {
    if (!(target instanceof Element)) return null;

    const control = target.closest(CONTROL_SELECTOR);
    if (!control || control.matches(":disabled, [aria-disabled='true']")) {
      return null;
    }

    return control;
  }

  /* Exibe um contorno breve sem mover o controle nem recalcular o layout. */
  function showVisualFeedback(control) {
    const previousTimer = feedbackTimers.get(control);
    if (previousTimer) window.clearTimeout(previousTimer);

    control.classList.remove(FEEDBACK_CLASS);

    window.requestAnimationFrame(() => {
      if (!control.isConnected) return;

      control.classList.add(FEEDBACK_CLASS);

      const timer = window.setTimeout(() => {
        control.classList.remove(FEEDBACK_CLASS);
        feedbackTimers.delete(control);
      }, FEEDBACK_DURATION_MS);

      feedbackTimers.set(control, timer);
    });
  }

  /* Cria um único AudioContext quando o primeiro clique autoriza o áudio. */
  function prepareAudioContext() {
    if (audioContext) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      audioContext = new AudioContextClass();
    }
    catch {
      audioContext = null;
    }
  }

  /* Sintetiza um “plup” breve, suave e limitado em volume. */
  function playPlupSound() {
    const time = performance.now();
    if (time - lastSoundTime < SOUND_COOLDOWN_MS) return;

    prepareAudioContext();
    if (!audioContext) return;

    lastSoundTime = time;

    const playTone = () => {
      if (!audioContext || audioContext.state === "closed") return;

      const startTime = audioContext.currentTime;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(620, startTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        390,
        startTime + 0.065,
      );

      volume.gain.setValueAtTime(0.0001, startTime);
      volume.gain.exponentialRampToValueAtTime(0.035, startTime + 0.008);
      volume.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);

      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + 0.075);

      oscillator.addEventListener("ended", () => {
        oscillator.disconnect();
        volume.disconnect();
      }, { once: true });
    };

    if (audioContext.state === "suspended") {
      audioContext.resume().then(playTone).catch(() => {});
      return;
    }

    playTone();
  }

  /* Executa os dois retornos em cliques reais, inclusive os feitos no teclado. */
  function handleActionClick(event) {
    if (!event.isTrusted) return;

    const control = findActionControl(event.target);
    if (!control) return;

    showVisualFeedback(control);
    playPlupSound();
  }

  document.addEventListener("click", handleActionClick, true);
})();
