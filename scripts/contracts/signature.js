"use strict";

/* Captura a assinatura desenhada e lê PDFs anexados pela pessoa. */
(function initializeSignatureTools() {
  function createPad(canvas, clearButton) {
    const context = canvas.getContext("2d");
    let strokes = [];
    let activeStroke = null;
    let pointerId = null;
    const pencilSound = window.PencilSound.create();

    function point(event) {
      const bounds = canvas.getBoundingClientRect();
      return [
        Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
        Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
      ];
    }

    function redraw() {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = getComputedStyle(canvas).getPropertyValue("--signature-ink").trim()
        || "#5148B8";
      context.lineWidth = 2.8;
      context.lineCap = "round";
      context.lineJoin = "round";
      strokes.forEach((stroke) => {
        if (!stroke.length) return;
        context.beginPath();
        context.moveTo(stroke[0][0] * canvas.width, stroke[0][1] * canvas.height);
        stroke.slice(1).forEach(([x, y]) => {
          context.lineTo(x * canvas.width, y * canvas.height);
        });
        context.stroke();
      });
    }

    canvas.addEventListener("pointerdown", (event) => {
      if (pointerId !== null || event.button !== 0) return;
      pointerId = event.pointerId;
      pencilSound.start(event);
      canvas.setPointerCapture(pointerId);
      activeStroke = [point(event)];
      strokes.push(activeStroke);
    });

    canvas.addEventListener("pointermove", (event) => {
      if (event.pointerId !== pointerId || !activeStroke || activeStroke.length >= 1500) return;
      pencilSound.move(event);
      activeStroke.push(point(event));
      redraw();
      canvas.dispatchEvent(new Event("signaturechange"));
    });

    function finish(event) {
      if (event.pointerId !== pointerId) return;
      if (activeStroke?.length < 2) strokes.pop();
      pointerId = null;
      pencilSound.stop();
      activeStroke = null;
      redraw();
    }

    canvas.addEventListener("pointerup", finish);
    canvas.addEventListener("pointercancel", finish);
    canvas.addEventListener("lostpointercapture", finish);
    clearButton.addEventListener("click", () => {
      pencilSound.stop();
      strokes = [];
      redraw();
      canvas.dispatchEvent(new Event("signaturechange"));
    });

    /* Atualiza a cor dos traços existentes ao trocar o tema. */
    const themeObserver = new MutationObserver(redraw);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return {
      getStrokes: () => strokes.filter((stroke) => stroke.length > 1),
    };
  }

  /* Confere o cabeçalho do arquivo antes de armazenar o PDF. */
  async function readSignedPdf(file) {
    if (!file || file.size > 800 * 1024) {
      throw new Error("Selecione um PDF assinado de até 800 KB.");
    }
    const header = await file.slice(0, 5).text();
    if (header !== "%PDF-") throw new Error("O arquivo selecionado não é um PDF válido.");
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, dataUrl: reader.result });
      reader.onerror = () => reject(new Error("Não foi possível ler o PDF."));
      reader.readAsDataURL(new Blob([file], { type: "application/pdf" }));
    });
  }

  window.ContractSignatures = { createPad, readSignedPdf };
})();
