"use strict";

/* Editor das condições comerciais. O contrato guarda uma cópia desta seleção. */
(function initializePlanEditor() {
  const plans = window.PaymentPlans;
  const calc = window.PaymentCalculations;

  function create(form) {
    const root = form.querySelector("[data-plan-editor]");
    const find = (selector) => root.querySelector(selector);
    const mode = find("[data-plan-mode]");
    const list = find("[data-stage-list]");
    let milestones = plans.defaults().milestones;
    let locked = false;

    Object.entries(plans.labels).forEach(([value, label]) => {
      mode.add(new Option(label, value));
    });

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
            input.min = "1";
            input.max = "100";
            input.step = "1";
          }
          input.addEventListener("input", () => {
            stage[key] = type === "number" ? Number(input.value) : input.value;
          });
          wrapper.append(input);
          row.append(wrapper);
        });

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
      return {
        mode: mode.value,
        firstDate: find("[data-plan-date]").value,
        count: Number(find("[data-plan-quantity]").value),
        entryPercent: Number(find("[data-plan-percent]").value),
        termDays: Number(find("[data-plan-days]").value),
        methodFeeBps: Math.round(Number(find("[data-plan-tariff]").value) * 100),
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
      find("[data-plan-tariff]").value = plan.methodFeeBps / 100;
      find("[data-plan-payer]").value = plan.methodFeePayer;
      milestones = plan.milestones.map((stage) => ({ ...stage }));
      renderStages();
      updateVisibility();
    }

    function preview(total, deadline) {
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
