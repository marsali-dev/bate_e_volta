"use strict";

/* Gera um PDF local com texto paginado e assinaturas desenhadas. */
(function initializeContractPdf() {
  const windowsCharacters = {
    "€": 128, "‚": 130, "ƒ": 131, "„": 132, "…": 133,
    "†": 134, "‡": 135, "ˆ": 136, "‰": 137, "Š": 138,
    "‹": 139, "Œ": 140, "Ž": 142, "‘": 145, "’": 146,
    "“": 147, "”": 148, "•": 149, "–": 150, "—": 151,
    "˜": 152, "™": 153, "š": 154, "›": 155, "œ": 156,
    "ž": 158, "Ÿ": 159,
  };

  /* Escapa o texto para a codificação WinAnsi do PDF. */
  function pdfText(value) {
    return Array.from(String(value)).map((character) => {
      const code = windowsCharacters[character] ?? character.codePointAt(0);
      if (character === "(" || character === ")" || character === "\\") {
        return "\\" + character;
      }
      if (code >= 32 && code <= 126) return character;
      if (code >= 128 && code <= 255) return "\\" + code.toString(8).padStart(3, "0");
      return "?";
    }).join("");
  }

  function wrapText(text) {
    const lines = [];
    const measure = document.createElement("canvas").getContext("2d");
    measure.font = "11px Arial";
    String(text).split(/\r?\n/).forEach((paragraph) => {
      let line = "";
      const words = paragraph.split(/\s+/).filter(Boolean);
      words.forEach((word) => {
        if (line && measure.measureText(`${line} ${word}`).width > 490) {
          lines.push(line);
          line = "";
        }
        for (const character of (line ? ` ${word}` : word)) {
          if (line && measure.measureText(line + character).width > 490) {
            lines.push(line);
            line = "";
          }
          line += character;
        }
      });
      lines.push(line);
    });
    return lines;
  }

  function drawSignature(strokes, x, y) {
    let commands = "q 0.25 0.25 0.55 RG 1.2 w 1 J 1 j\n";
    (strokes || []).forEach((stroke) => {
      if (stroke.length < 2) return;
      stroke.forEach(([px, py], index) => {
        const sx = (x + px * 190).toFixed(2);
        const sy = (y + (1 - py) * 52).toFixed(2);
        commands += `${sx} ${sy} ${index ? "l" : "m"}\n`;
      });
      commands += "S\n";
    });
    return commands + "Q\n";
  }

  function makePages(text, signatures, draftSignature) {
    const pages = [];
    let content = "";
    let y = 790;

    function nextPage() {
      pages.push(content);
      content = "";
      y = 790;
    }

    function addLine(line) {
      if (y < 55) nextPage();
      content += `BT /F1 11 Tf 48 ${y} Td (${pdfText(line)}) Tj ET\n`;
      y -= 15;
    }

    wrapText(text).forEach(addLine);
    const entries = Object.entries(signatures || {});
    if (entries.length) {
      addLine("");
      addLine("ASSINATURAS REGISTRADAS");
      entries.forEach(([role, signature]) => {
        if (y < 125) nextPage();
        addLine(`${role === "publicador" ? "Contratante" : "Prestadora"}: ${signature.name}`);
        if (signature.title) addLine(`Cargo: ${signature.title}`);
        addLine(`Registro: ${new Date(signature.signedAt).toLocaleString("pt-BR")}`);
        if (signature.strokes?.length) {
          content += drawSignature(signature.strokes, 48, y - 52);
          y -= 60;
        }
        addLine("");
      });
    }
    if (draftSignature) {
      addLine("PRÉVIA DE ASSINATURA · NÃO CONFIRMADA");
      addLine(`${draftSignature.role === "publicador" ? "Contratante" : "Prestadora"}: `
        + (draftSignature.name || "Nome não informado"));
      if (draftSignature.title) addLine(`Cargo: ${draftSignature.title}`);
      if (draftSignature.strokes?.length) {
        if (y < 115) nextPage();
        content += drawSignature(draftSignature.strokes, 48, y - 52);
        y -= 60;
      }
    }
    if (content) pages.push(content);
    return pages;
  }

  function buildPdf(text, signatures, draftSignature = null) {
    const pages = makePages(text, signatures, draftSignature);
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] >>`,
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ];
    pages.forEach((stream, index) => {
      const streamId = 5 + index * 2;
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${streamId} 0 R >>`);
      objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
    });

    let document = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(document.length);
      document += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xref = document.length;
    document += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach((offset) => {
      document += `${String(offset).padStart(10, "0")} 00000 n \n`;
    });
    document += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([document], { type: "application/pdf" });
  }

  function download(text, signatures, revision, draftSignature = null) {
    const url = URL.createObjectURL(buildPdf(text, signatures, draftSignature));
    const link = document.createElement("a");
    link.href = url;
    link.download = `contrato${revision ? `-versao-${revision}` : "-rascunho"}.pdf`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.ContractPdf = { buildPdf, download };
})();
