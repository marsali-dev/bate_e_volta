"use strict";

/* Confirma a exclusão no diálogo acessível da página de publicações. */
window.PublicationDeletion = {
  confirm(title) {
    const dialog = document.querySelector(".publication-delete-dialog");
    if (!dialog || dialog.open) return Promise.resolve(false);

    dialog.querySelector("[data-delete-name]").textContent = title;
    dialog.returnValue = "cancel";

    return new Promise(resolve => {
      dialog.addEventListener("close", () => {
        resolve(dialog.returnValue === "confirm");
      }, { once: true });
      dialog.showModal();
    });
  }
};
