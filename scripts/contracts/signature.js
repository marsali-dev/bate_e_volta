"use strict";

/* Captura a assinatura desenhada diretamente no site. */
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

  window.ContractSignatures = { createPad };
})();
