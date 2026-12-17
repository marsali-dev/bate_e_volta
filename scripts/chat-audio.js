"use strict";

/* Áudio local do bate-papo, com toque pré-carregado e alternativa sintetizada. */
(function initializeChatAudio(root) {
  let context;
  let pendingMessage = false;
  const lastPlayed = new Map();
  const scriptUrl = document.currentScript?.src;
  const chimeUrl = scriptUrl && new URL("../assets/notification-chime.wav", scriptUrl).href;
  const chime = chimeUrl && root.Audio ? new root.Audio(chimeUrl) : null;
  if (chime) {
    chime.preload = "auto";
    chime.volume = 0.55;
  }

  /* Toca o arquivo local desde o início a cada aviso. */
  async function playChime() {
    if (!chime) return false;
    try {
      chime.currentTime = 0;
      await chime.play();
      return true;
    }
    catch {
      return false;
    }
  }

  async function unlock() {
    if (context?.state === "running") return true;
    const AudioContextClass = root.AudioContext || root.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      if (!context || context.state === "closed") context = new AudioContextClass();
      if (context.state === "suspended") {
        // Alguns navegadores deixam resume pendente até um gesto do usuário.
        await Promise.race([
          context.resume(),
          new Promise(resolve => setTimeout(resolve, 600))
        ]);
      }
      return context.state === "running";
    }
    catch {
      return false;
    }
  }

  function tone(frequency, start, duration, volume, endFrequency = frequency) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }

  async function play(kind) {
    const now = performance.now();
    if (now - (lastPlayed.get(kind) ?? -Infinity) < 300) return true;
    if (kind === "message" && await playChime()) {
      lastPlayed.set(kind, now);
      pendingMessage = false;
      return true;
    }
    if (!context && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      if (kind === "message") pendingMessage = true;
      return false;
    }
    if (!await unlock()) {
      if (kind === "message") pendingMessage = true;
      return false;
    }
    if (kind === "message") pendingMessage = false;
    lastPlayed.set(kind, now);
    try {
      const start = context.currentTime + 0.01;
      if (kind === "error") tone(240, start, 0.17, 0.075, 145);
      else {
        // Alternativa suave caso o arquivo local não possa ser reproduzido.
        tone(659.25, start, 0.22, 0.035);
        tone(880, start + 0.13, 0.32, 0.03);
      }
      return true;
    }
    catch {
      return false;
    }
  }

  // Se o navegador bloqueou o toque, reproduz o aviso pendente no próximo gesto.
  async function unlockOnInteraction() {
    if (context?.state === "running" && !pendingMessage) return;
    if (!await unlock()) return;
    if (pendingMessage) await play("message");
  }
  document.addEventListener("pointerdown", unlockOnInteraction, true);
  document.addEventListener("keydown", unlockOnInteraction, true);
  root.ChatAudio = { unlock, play };
})(globalThis);
