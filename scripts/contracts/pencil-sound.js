"use strict";

/*
 * Reproduz uma gravação de lápis real. O áudio fica silencioso nas pausas
 * e nunca começa antes do gesto de assinatura.
 */
(function initializePencilSound() {
  function create() {
    const audio = document.querySelector("[data-pencil-audio]");
    const toggle = document.querySelector("[data-pencil-toggle]");
    let drawing = false;
    let previous;
    let idleTimer;
    let fadeFrame;
    let stroke = 0;
    let enabled = toggle?.getAttribute("aria-pressed") !== "false";

    if (!audio) return { start() {}, move() {}, stop() {} };
    audio.loop = true;
    audio.volume = 0;

    /* Varia o volume gradualmente para evitar estalos ao parar. */
    function fadeTo(target, pauseAfter = false) {
      cancelAnimationFrame(fadeFrame);
      const initial = audio.volume;
      const start = performance.now();
      function frame(time) {
        const progress = Math.max(0, Math.min(1, (time - start) / 30));
        audio.volume = initial + (target - initial) * progress;
        if (progress < 1) fadeFrame = requestAnimationFrame(frame);
        else if (pauseAfter) audio.pause();
      }
      fadeFrame = requestAnimationFrame(frame);
    }

    function play() {
      const promise = audio.play();
      promise?.catch(() => {
        // A assinatura continua funcionando se o navegador bloquear o áudio.
      });
    }

    function start(event) {
      if (!enabled) return;
      drawing = true;
      previous = { x: event.clientX, y: event.clientY };
      cancelAnimationFrame(fadeFrame);
      audio.volume = 0;
      // Pontos diferentes da gravação evitam repetir o mesmo início.
      if (audio.readyState >= 1) {
        audio.currentTime = [0.3, 1.4, 2.2, 0.8][stroke++ % 4];
      }
      play();
    }

    function move(event) {
      if (!drawing || !previous) return;
      const distance = Math.hypot(event.clientX - previous.x, event.clientY - previous.y);
      previous = { x: event.clientX, y: event.clientY };
      if (!distance) return;
      if (audio.paused) play();
      fadeTo(0.10);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => fadeTo(0, true), 45);
    }

    function stop() {
      drawing = false;
      previous = null;
      window.clearTimeout(idleTimer);
      fadeTo(0, true);
    }

    toggle?.addEventListener("click", () => {
      enabled = !enabled;
      toggle.setAttribute("aria-pressed", String(enabled));
      toggle.title = enabled ? "Som de lápis ativado" : "Som de lápis desativado";
      if (!enabled) stop();
    });
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
    });
    return { start, move, stop };
  }

  window.PencilSound = { create };
})();
