"use strict";

/* Histórico demonstrativo, separado dos documentos e da versão contratual. */
(function initializePaymentHistory() {
  function add(state, message) {
    state.history.unshift({ at: new Date().toISOString(), message });
  }

  function render(host, entries) {
    host.replaceChildren();
    entries.forEach((entry) => {
      const row = document.createElement("li");
      const time = new Date(entry.at).toLocaleString("pt-BR");
      row.textContent = time + " · " + entry.message;
      host.append(row);
    });
  }

  window.PaymentHistory = { add, render };
})();
