"use strict";

/* Editor das condições comerciais. O contrato guarda uma cópia desta seleção. */
(function initializePlanEditor() {
  const plans = window.PaymentPlans;
  const calc = window.PaymentCalculations;
  const tariffs = window.PaymentTariffs;

  function create(form) {
    const root = form.querySelector("[data-plan-editor]");
    const find = (selector) => root.querySelector(selector);
    const mode = find("[data-plan-mode]");
    const list = find("[data-stage-list]");
    const method = find("[data-plan-method]");
    const cardCount = find("[data-card-count]");
    let milestones = plans.defaults().milestones;
    let locked = false;
    let contractTotal = 0;
    let savedTariff = null;

    Object.entries(plans.labels).forEach(([value, label]) => {
      mode.add(new Option(label, value));
    });
    Object.entries(tariffs.table).forEach(([value, rule]) => {
      method.add(new Option(rule.label, value));
    });
    const legacyOption = new Option("Tarifa da versão anterior", "legacy");
    legacyOption.hidden = true;
    method.add(legacyOption);
    for (let count = 1; count <= tariffs.table.credit.maxCardInstallments; count++) {
      cardCount.add(new Option(count === 1 ? "À vista (1x)" : `${count} parcelas`, count));
    }

    function currentTariff() {
      const count = method.value === "credit" ? Number(cardCount.value) : 1;
      if (savedTariff?.method === method.value && savedTariff.cardInstallments === count) {
        return savedTariff;
      }
      return tariffs.quote(method.value, count);
    }

    function updateMethod() {
      find("[data-card-installments]").hidden = method.value !== "credit";
      find("[data-card-note]").hidden = method.value !== "credit";
      const tariff = currentTariff();
      find("[data-tariff-note]").textContent = "Tarifa simulada · " + tariffs.description(tariff, calc.money);
      syncControls();
    }

    function renderStages() {
      list.replaceChildren();
      milestones.forEach((stage, index) => {
        const row = document.createElement("div");
        row.className = "payment-stage-row";

        [
          ["Nome da etapa", "label", "text"],
          ["Vencimento", "date", "date"],
          ["Percentual", "percent", "number"],
        ].forEach(([label, key, type]) => {
          const wrapper = document.createElement("label");
          wrapper.textContent = label;
          const input = document.createElement("input");
          input.type = type;
          input.value = stage[key];
          input.maxLength = 100;
          if (type === "number") {
            input.min = "0.01";
            input.max = "100";
            input.step = "0.01";
            wrapper.className = "payment-stage-percent";
          }
          input.addEventListener("input", () => {
            stage[key] = type === "number" ? Number(input.value) : input.value;
          });
          if (type === "number") {
            const unit = document.createElement("span");
            unit.className = "payment-percent-input";
            const suffix = document.createElement("span");
            suffix.textContent = "%";
            suffix.setAttribute("aria-hidden", "true");
            unit.append(input, suffix);
            wrapper.append(unit);
          }
          else wrapper.append(input);
          row.append(wrapper);
        });

        // O valor é calculado sobre o total bruto do contrato.
        const amount = document.createElement("div");
        amount.className = "payment-stage-amount";
        const caption = document.createElement("span");
        caption.textContent = "Valor da etapa";
        const value = document.createElement("strong");
        value.dataset.stageAmount = "";
        amount.append(caption, value);
        row.append(amount);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "btn btn-secondary";
        remove.textContent = "Remover";
        remove.disabled = milestones.length <= 2;
        remove.addEventListener("click", () => {
          milestones.splice(index, 1);
          renderStages();
          changed();
        });
        row.append(remove);
        list.append(row);
      });
      updateStageAmounts();
    }

    /* Atualiza valores mesmo antes de preencher datas ou atingir 100%. */
    function updateStageAmounts() {
      const weights = milestones.map((stage) => stage.percent);
      const valid = weights.every((value) => Number.isFinite(value) && value >= 0 && value <= 100 &&
        Math.abs(value * 100 - Math.round(value * 100)) < 0.000001);
      const amounts = valid ? plans.stageAmounts(contractTotal, weights) : [];
      list.querySelectorAll("[data-stage-amount]").forEach((node, index) => {
        node.textContent = valid ? calc.money(amounts[index]) : "—";
      });
      const allocated = amounts.reduce((sum, amount) => sum + amount, 0);
      const percent = valid ? weights.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100 : 0;
      const formatPercent = (value) => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
      const balance = contractTotal - allocated;
      find("[data-stage-total]").textContent = calc.money(contractTotal);
      find("[data-stage-allocated]").textContent = valid
        ? `${calc.money(allocated)} · ${formatPercent(percent)}%` : "—";
      find("[data-stage-balance-label]").textContent = percent > 100
        ? "Excedente" : "Falta distribuir";
      find("[data-stage-balance]").textContent = valid
        ? `${calc.money(Math.abs(balance))} · ${formatPercent(Math.abs(100 - percent))}%` : "—";
      find(".payment-stage-totals").classList.toggle("is-over-budget", valid && percent > 100);
    }

    function changed() {
      root.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function updateVisibility() {
      const value = mode.value;
      find("[data-plan-first]").hidden = ["delivery", "stages"].includes(value);
      find("[data-plan-count]").hidden = !["installments", "monthly"].includes(value);
      find("[data-plan-entry]").hidden = value !== "entry";
      find("[data-plan-term]").hidden = value !== "commercial";
      find("[data-plan-stages]").hidden = value !== "stages";
      syncControls();
    }

    function read() {
      const tariff = currentTariff();
      // Mantém o formato antigo ao reabrir um contrato já registrado.
      const savedFields = tariff.method === "legacy"
        ? { methodFeeBps: tariff.methodFeeBps } : tariff;
      return {
        mode: mode.value,
        firstDate: find("[data-plan-date]").value,
        count: Number(find("[data-plan-quantity]").value),
        entryPercent: Number(find("[data-plan-percent]").value),
        termDays: Number(find("[data-plan-days]").value),
        ...savedFields,
        methodFeePayer: find("[data-plan-payer]").value,
        milestones: milestones.map((stage) => ({ ...stage })),
      };
    }

    function fill(value) {
      const plan = plans.normalize(value);
      mode.value = plan.mode;
      find("[data-plan-date]").value = plan.firstDate;
      find("[data-plan-quantity]").value = plan.count;
      find("[data-plan-percent]").value = plan.entryPercent;
      find("[data-plan-days]").value = plan.termDays;
      savedTariff = {
        method: plan.method, cardInstallments: plan.method === "credit" ? plan.cardInstallments : 1,
        methodFeeBps: plan.methodFeeBps, methodFeeFixedCents: plan.methodFeeFixedCents || 0,
      };
      legacyOption.hidden = plan.method !== "legacy";
      method.value = plan.method;
      cardCount.value = savedTariff.cardInstallments;
      find("[data-plan-payer]").value = plan.methodFeePayer;
      milestones = plan.milestones.map((stage) => ({ ...stage }));
      renderStages();
      updateVisibility();
      updateMethod();
    }

    function preview(total, deadline) {
      contractTotal = Math.max(0, Number.isSafeInteger(total) ? total : 0);
      updateStageAmounts();
      const plan = read();
      const error = plans.validate(plan, total, deadline);
      const output = find("[data-plan-preview]");
      if (error) {
        output.textContent = error;
        return;
      }
      output.textContent = plans.schedule(plan, total, deadline)
        .map((row) => row.label + " · " + calc.money(row.amount) + " · " + calc.dateLabel(row.date))
        .join(" | ");
    }

    function syncControls() {
      root.querySelectorAll("input, select, button").forEach((control) => {
        control.disabled = locked || Boolean(control.closest("[hidden]")) ||
          (control.hasAttribute("data-add-stage") && milestones.length >= 12);
      });
      if (!locked) {
        list.querySelectorAll("button").forEach((button) => {
          button.disabled = find("[data-plan-stages]").hidden || milestones.length <= 2;
        });
      }
    }

    function setReadOnly(readOnly) {
      locked = readOnly;
      syncControls();
    }

    mode.addEventListener("change", updateVisibility);
    method.addEventListener("change", updateMethod);
    cardCount.addEventListener("change", updateMethod);
    find("[data-add-stage]").addEventListener("click", () => {
      if (milestones.length >= 12) return;
      milestones.push({ label: "Etapa " + (milestones.length + 1), date: "", percent: 1 });
      renderStages();
      find("[data-add-stage]").disabled = milestones.length >= 12;
      changed();
    });
    list.addEventListener("click", () => {
      find("[data-add-stage]").disabled = milestones.length >= 12;
    });
    fill();
    return { read, fill, preview, setReadOnly };
  }

  window.PaymentPlanEditor = { create };
})();
