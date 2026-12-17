"use strict";

/* Estado visual da geração, com cancelamento e foco no diálogo. */
(function initializeGenerationUi() {
  function create(dialog, button) {
    const message = dialog.querySelector("[data-generation-message]");
    const cancel = dialog.querySelector("[data-cancel-generation]");
    const label = button.querySelector("[data-ai-label]");
    const spinner = button.querySelector("[data-button-spinner]");
    let cancelAction = null;

    cancel.addEventListener("click", () => cancelAction?.());
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      cancelAction?.();
    });

    function start(onCancel) {
      cancelAction = onCancel;
      button.classList.add("is-generating");
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      label.textContent = "Gerando contrato…";
      spinner.hidden = false;
      message.textContent = "Preparando os termos do contrato.";
      if (!dialog.open) dialog.showModal();
    }

    function setMessage(text) {
      message.textContent = text;
    }

    function finish() {
      cancelAction = null;
      if (dialog.open) dialog.close();
      button.classList.remove("is-generating");
      button.removeAttribute("aria-busy");
      button.disabled = false;
      label.textContent = "Gerar contrato com IA";
      spinner.hidden = true;
      button.focus({ preventScroll: true });
    }

    return { start, setMessage, finish };
  }

  window.ContractGenerationUi = { create };
})();
