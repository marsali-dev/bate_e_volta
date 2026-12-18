"use strict";

/* Exibe os blocos de assinatura junto ao documento, sem alterar o texto assinado. */
(function initializeSignaturePreview(root) {
  function render(host, parties, signatures, draft) {
    const heading = document.createElement("h3");
    heading.textContent = "Assinaturas do contrato";
    const grid = document.createElement("div");
    grid.className = "contract-signature-grid";

    for (const role of ["publicador", "proponente"]) {
      const saved = signatures[role];
      const hasDraft = Boolean(draft?.name || draft?.title || draft?.strokes?.length);
      const changed = hasDraft && draft?.role === role && (!saved || draft.name !== saved.name
        || draft.title !== (saved.title || "") || draft.strokes.length > 0);
      const entry = changed ? draft : saved;
      const card = document.createElement("div");
      card.className = "contract-signature-card";
      const company = document.createElement("strong");
      company.textContent = parties[role] || (role === "publicador" ? "Contratante" : "Prestadora");
      const name = document.createElement("p");
      name.textContent = entry?.name || "Nome a informar na assinatura";
      const title = document.createElement("p");
      title.textContent = entry?.title || "";
      title.hidden = !title.textContent;
      card.append(company, name, title);

      if (entry?.strokes?.length) {
        const canvas = document.createElement("canvas");
        canvas.width = 720;
        canvas.height = 200;
        canvas.setAttribute("aria-label", "Traços da assinatura");
        const context = canvas.getContext("2d");
        context.strokeStyle = getComputedStyle(host).color;
        context.lineWidth = 3;
        context.lineCap = "round";
        context.lineJoin = "round";
        entry.strokes.forEach((stroke) => {
          if (!stroke.length) return;
          context.beginPath();
          context.moveTo(stroke[0][0] * 720, stroke[0][1] * 200);
          stroke.slice(1).forEach(([x, y]) => context.lineTo(x * 720, y * 200));
          context.stroke();
        });
        card.append(canvas);
      }

      const status = document.createElement("small");
      status.textContent = changed ? "Prévia · ainda não assinada"
        : saved ? "Assinatura registrada" : "Aguardando assinatura";
      card.append(status);
      grid.append(card);
    }
    host.replaceChildren(heading, grid);
  }

  root.ContractSignaturePreview = { render };
})(globalThis);
