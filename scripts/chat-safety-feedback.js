"use strict";

/* Aviso visual e som curto para tentativas bloqueadas. */
(function initializeSafetyFeedback(root) {
  /* Ícone compartilhado pelo aviso inicial e pelas tentativas bloqueadas. */
  function warningIcon() {
    return `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M13.3 4.8a3.1 3.1 0 0 1 5.4 0l11 19.3a3.1 3.1 0 0 1-2.7 4.6H5a3.1 3.1 0 0 1-2.7-4.6z"
        fill="currentColor"/>
      <path d="M16 10v8" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="16" cy="23" r="1.8" fill="#fff"/>
    </svg>`;
  }

  function render(element, message, violation) {
    element.replaceChildren();
    element.classList.toggle("is-violation", Boolean(message && violation));
    if (!message) return;
    if (violation) {
      const icon = document.createElement("span");
      icon.className = "safety-error-face";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = warningIcon();
      element.append(icon);
    }
    const text = document.createElement("span");
    text.textContent = message;
    element.append(text);
    if (violation) root.ChatAudio?.play("error");
  }

  root.ChatSafetyFeedback = { render, warningIcon };
})(globalThis);
