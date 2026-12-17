"use strict";

/* Aviso visual e som curto para tentativas bloqueadas. */
(function initializeSafetyFeedback(root) {
  function render(element, message, violation) {
    element.replaceChildren();
    element.classList.toggle("is-violation", Boolean(message && violation));
    if (!message) return;
    if (violation) {
      const icon = document.createElement("span");
      icon.className = "safety-error-face";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = `<svg viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="14" fill="#DC2626"/>
        <path d="m9 10 5 2m9-2-5 2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        <circle cx="11.5" cy="14.5" r="1.5" fill="#fff"/>
        <circle cx="20.5" cy="14.5" r="1.5" fill="#fff"/>
        <path d="M10 23c2-5 10-5 12 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
      element.append(icon);
    }
    const text = document.createElement("span");
    text.textContent = message;
    element.append(text);
    if (violation) root.ChatAudio?.play("error");
  }

  root.ChatSafetyFeedback = { render };
})(globalThis);
