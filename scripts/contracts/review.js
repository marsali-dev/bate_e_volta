"use strict";

/*
 * Marca-texto da revisão. Os intervalos ficam separados do contrato original.
 * A leitura usa nós de texto para preservar espaços e quebras de linha.
 */
(function initializeContractReview() {
  function create(form, onSend) {
    const documentField = form.elements.namedItem("text");
    const editor = form.querySelector("[data-document-editor]");
    const reader = form.querySelector("[data-contract-reader]");
    const tools = form.querySelector("[data-review-tools]");
    const panel = form.querySelector("[data-contest]");
    const markButton = form.querySelector("[data-mark-passage]");
    const hint = form.querySelector("[data-mark-hint]");
    const quoteBox = form.querySelector("[data-selected-passage]");
    const comment = form.querySelector("[data-contest-comment]");
    const reason = form.querySelector("[data-contest-reason]");
    const status = form.querySelector("[data-contest-status]");
    let enabled = false;
    let marking = false;
    let pointerDown = false;
    let passages = [];
    let fontSize = 16;
    let selectionTimer;

    /* O zoom modifica somente a apresentação da leitura. */
    function zoom(amount) {
      fontSize = Math.max(14, Math.min(24, fontSize + amount));
      reader.style.fontSize = fontSize + "px";
    }

    /* Reconstrói o texto com marcações sem inserir HTML fornecido pelo usuário. */
    function renderHighlighted(host, text, ranges) {
      const fragment = document.createDocumentFragment();
      let cursor = 0;
      ranges.forEach((passage) => {
        if (!Number.isInteger(passage.start) || !Number.isInteger(passage.end) ||
          passage.start < cursor || passage.end <= passage.start || passage.end > text.length) return;
        fragment.append(document.createTextNode(text.slice(cursor, passage.start)));
        const highlight = document.createElement("mark");
        highlight.className = "contract-highlight";
        highlight.textContent = text.slice(passage.start, passage.end);
        fragment.append(highlight);
        cursor = passage.end;
      });
      fragment.append(document.createTextNode(text.slice(cursor)));
      host.replaceChildren(fragment);
    }

    function renderReader() {
      renderHighlighted(reader, documentField.value, passages);
    }

    /* Converte a seleção do navegador em posições no texto original. */
    function selectedRange() {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
      const range = selection.getRangeAt(0);
      if (!reader.contains(range.startContainer) || !reader.contains(range.endContainer)) {
        return null;
      }
      const before = range.cloneRange();
      before.selectNodeContents(reader);
      before.setEnd(range.startContainer, range.startOffset);
      const start = before.toString().length;
      const end = start + range.toString().length;
      return end > start ? { start, end } : null;
    }

    /* Une seleções sobrepostas para manter cada trecho legível. */
    function addPassage(next) {
      const sorted = [...passages, next].sort((a, b) => a.start - b.start);
      const merged = [];
      sorted.forEach((item) => {
        const previous = merged[merged.length - 1];
        if (previous && item.start <= previous.end) {
          previous.end = Math.max(previous.end, item.end);
        }
        else merged.push({ ...item });
      });
      passages = merged;
    }

    /* A lista permite retirar uma marcação antes de enviar. */
    function renderPassages() {
      quoteBox.replaceChildren();
      passages.forEach((passage, index) => {
        const row = document.createElement("div");
        const block = document.createElement("blockquote");
        block.textContent = documentField.value.slice(passage.start, passage.end);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "btn btn-secondary";
        remove.textContent = "Remover marcação";
        remove.addEventListener("click", () => {
          passages.splice(index, 1);
          renderReader();
          renderPassages();
        });
        row.append(block, remove);
        quoteBox.append(row);
      });
      quoteBox.hidden = passages.length === 0;
    }

    function commitSelection() {
      if (!enabled || !marking || pointerDown) return;
      const range = selectedRange();
      if (!range) return;
      addPassage(range);
      window.getSelection().removeAllRanges();
      renderReader();
      renderPassages();
      status.textContent = "Trecho destacado em amarelo. Escreva sua observação abaixo.";
    }

    /* O atraso atende também às alças de seleção em telas sensíveis ao toque. */
    function scheduleSelection() {
      window.clearTimeout(selectionTimer);
      selectionTimer = window.setTimeout(commitSelection, 350);
    }

    reader.addEventListener("pointerdown", () => {
      pointerDown = true;
      window.clearTimeout(selectionTimer);
    });
    document.addEventListener("pointerup", () => {
      if (!pointerDown) return;
      pointerDown = false;
      scheduleSelection();
    });
    document.addEventListener("pointercancel", () => {
      pointerDown = false;
      scheduleSelection();
    });
    document.addEventListener("selectionchange", () => {
      if (enabled && marking && !pointerDown && selectedRange()) scheduleSelection();
    });
    reader.addEventListener("keyup", (event) => {
      if (!event.shiftKey) scheduleSelection();
    });

    form.querySelector("[data-zoom-out]").addEventListener("click", () => zoom(-2));
    form.querySelector("[data-zoom-in]").addEventListener("click", () => zoom(2));
    markButton.addEventListener("click", () => {
      if (!enabled) return;
      marking = !marking;
      markButton.setAttribute("aria-pressed", String(marking));
      markButton.setAttribute("aria-expanded", String(marking));
      panel.hidden = !marking;
      reader.classList.toggle("is-marking", marking);
      hint.textContent = marking
        ? "Selecione no contrato o trecho que gerou dúvida ou que deseja mudar."
        : "Use Marcar texto se tiver dúvidas ou discordar de algum ponto do contrato.";
      status.textContent = marking
        ? "Selecione um trecho e explique sua observação para solicitar a revisão."
        : "";
      if (!marking) window.clearTimeout(selectionTimer);
      if (marking) reader.focus();
    });

    form.querySelector("[data-send-contest]").addEventListener("click", async () => {
      if (!enabled || !marking) return;
      commitSelection();
      if (!passages.length || !comment.value.trim()) {
        status.textContent = "Destaque um trecho e escreva o motivo da revisão.";
        return;
      }
      const quote = passages
        .map((item) => documentField.value.slice(item.start, item.end))
        .join("\n\n");
      if (window.ChatSafety?.containsContact(comment.value) ||
        window.ChatSafety?.containsContact(quote)) {
        status.textContent = "Remova os dados de contato antes de enviar a revisão ao bate-papo.";
        return;
      }
      try {
        await onSend({
          ranges: passages.map((item) => ({ ...item })),
          quote,
          reason: reason.value,
          comment: comment.value.trim(),
        });
      }
      catch (error) {
        status.textContent = error.message || "Não foi possível enviar a revisão.";
      }
    });

    return {
      renderHighlighted,
      setEnabled(readOnly, canReview = readOnly, request = null) {
        if (enabled !== canReview) {
          enabled = canReview;
          marking = false;
          markButton.setAttribute("aria-pressed", "false");
          markButton.setAttribute("aria-expanded", "false");
          reader.classList.remove("is-marking");
          hint.textContent = "Use Marcar texto se tiver dúvidas ou discordar de algum ponto do contrato.";
        }
        editor.hidden = readOnly;
        reader.hidden = !readOnly;
        tools.hidden = !canReview;
        panel.hidden = !canReview || !marking;
        if (readOnly) {
          if (request?.ranges) passages = request.ranges;
          if (reader.textContent !== documentField.value || request?.ranges) {
            renderReader();
          }
        }
      },
    };
  }

  window.ContractReview = { create };
})();
