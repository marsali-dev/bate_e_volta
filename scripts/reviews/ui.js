"use strict";

/* Formulário, pendências e rankings de avaliações da beta local. */
(() => {
  let dialog;
  let context;
  const data = () => window.BateVoltaData;
  const account = () => window.BateVoltaAccount?.current() || null;
  const roleLabel = () => "Empresa que executou";

  function currentRole() {
    return "proponente";
  }

  function pending(role) {
    return ServiceReviews.pending(data().getCases(), role, account());
  }

  function createDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.className = "service-review-dialog";
    dialog.setAttribute("aria-labelledby", "serviceReviewTitle");
    dialog.innerHTML = `
      <form>
        <button class="dialog-close" type="button" data-review-close aria-label="Fechar">×</button>
        <span class="eyebrow">AVALIAÇÃO DO SERVIÇO</span>
        <h2 id="serviceReviewTitle"></h2>
        <p data-review-context></p>
        <label data-review-offer-label>Empresa que executou
          <select name="offerId"></select>
        </label>
        <fieldset class="review-rating-field">
          <legend>Nota obrigatória</legend>
          <div class="review-rating-options" data-rating-options></div>
        </fieldset>
        <label data-review-summary-label>Resumo da resolução (opcional)
          <textarea name="summary" rows="2" maxlength="2000" placeholder="Como o problema foi resolvido?"></textarea>
        </label>
        <label data-review-start-label>Data de início da execução (opcional)
          <input type="date" name="startedAt">
        </label>
        <label>Mais detalhes (opcional)
          <textarea name="comment" rows="4" maxlength="2000"
            placeholder="Conte como foi a experiência e o que pode melhorar."></textarea>
        </label>
        <p class="review-error" role="alert" data-review-error></p>
        <div class="review-dialog-actions">
          <button class="btn" type="button" data-review-close>Cancelar</button>
          <button class="btn btn-primary" type="submit" data-review-submit></button>
        </div>
      </form>`;
    const options = dialog.querySelector("[data-rating-options]");
    for (let rating = 0; rating <= 5; rating++) {
      const label = document.createElement("label");
      label.className = "review-rating-option";
      label.innerHTML = '<input type="radio" name="rating" required value="' + rating + '">' +
        '<span aria-hidden="true">' + (rating ? "★" : "0") + '</span>' +
        '<span class="sr-only">' + rating + ' de 5 estrelas</span>';
      options.append(label);
    }
    options.addEventListener("change", () => {
      const value = Number(dialog.querySelector('[name="rating"]:checked')?.value);
      options.querySelectorAll(".review-rating-option").forEach((label, index) => {
        label.classList.toggle("is-selected", value === 0 ? index === 0 : index > 0 && index <= value);
      });
    });
    dialog.querySelectorAll("[data-review-close]").forEach(button =>
      button.addEventListener("click", () => dialog.close()));
    dialog.querySelector("form").addEventListener("submit", submit);
    document.body.append(dialog);
    return dialog;
  }

  function open(publicationId, role, completing = false) {
    if (!completing && !pending(role).some(item => item.id === publicationId)) return;
    const publication = data().getCases().find(item => item.id === publicationId);
    if (!publication) return;
    if (completing && account() && !ServiceReviews.sameCompany(account(), publication.company, publication.cnpj)) return;
    const offers = ProposalStore.list(publication);
    const accepted = offers.filter(offer => offer.accepted);
    const choices = completing ? (accepted.length ? accepted : offers) :
      offers.filter(offer => offer.id === publication.completion?.offerId);
    if (!choices.length) return;
    context = { publicationId, role, completing };
    const modal = createDialog();
    const form = modal.querySelector("form");
    form.reset();
    modal.querySelectorAll(".review-rating-option").forEach(label => label.classList.remove("is-selected"));
    modal.querySelector("h2").textContent = completing ? "Concluir e avaliar serviço" : "Avaliar empresa";
    modal.querySelector("[data-review-context]").textContent = publication.title + " · " + roleLabel(role);
    modal.querySelector("[data-review-offer-label]").hidden = !completing;
    modal.querySelector("[data-review-summary-label]").hidden = !completing;
    modal.querySelector("[data-review-start-label]").hidden = !completing;
    form.elements.offerId.replaceChildren(...choices.map(offer => {
      const option = document.createElement("option");
      option.value = offer.id;
      option.textContent = offer.supplier;
      return option;
    }));
    modal.querySelector("[data-review-error]").textContent = "";
    modal.querySelector("[data-review-submit]").textContent = completing ? "Concluir e avaliar" : "Enviar avaliação";
    modal.showModal();
  }

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      data().saveServiceReview(context.publicationId, context.role, {
        rating: values.get("rating"), comment: values.get("comment"), summary: values.get("summary"),
        startedAt: values.get("startedAt"),
      }, context.completing ? values.get("offerId") : null);
      dialog.close();
      render();
    }
    catch (error) {
      dialog.querySelector("[data-review-error]").textContent = error.message;
    }
  }

  function renderReminder() {
    let reminder = document.querySelector(".review-reminder");
    const roles = ["proponente"];
    const waiting = roles.map(role => ({ role, count: pending(role).length })).filter(item => item.count);
    if (!waiting.length) {
      reminder?.remove();
      return;
    }
    if (!reminder) {
      reminder = document.createElement("aside");
      reminder.className = "review-reminder";
      reminder.setAttribute("aria-label", "Avaliações pendentes");
      document.querySelector(".site-header")?.after(reminder);
    }
    reminder.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = "Avaliações pendentes";
    reminder.append(title);
    waiting.forEach(({ role, count }) => {
      const link = document.createElement("a");
      link.href = data().pageUrl("avaliacoes.html", { perfil: role });
      link.textContent = roleLabel(role) + " · " + count;
      reminder.append(link);
    });
  }

  function renderPage() {
    const host = document.querySelector("[data-review-pending]");
    if (!host) return;
    const role = currentRole();
    const items = pending(role);
    host.innerHTML = items.length ? items.map(item => '<article class="review-list-item"><div><strong>' +
      ReviewDisplay.escape(item.title) + '</strong><p>' + ReviewDisplay.escape(item.company) +
      '</p></div><button class="btn btn-primary" type="button" data-review-open="' +
      ReviewDisplay.escape(item.id) + '">Avaliar empresa</button></article>').join("") :
      '<p class="review-empty">' + (account() ? "Nenhuma avaliação pendente para sua empresa." :
        '<a href="acesso.html?modo=entrar">Entre na conta</a> para consultar as pendências da sua empresa.') + '</p>';
    const history = document.querySelector("[data-review-history]");
    const current = account();
    const related = current ? data().getCases().filter(record => {
      const offer = record.completion && ServiceReviews.selectedOffer(record, record.completion.offerId);
      return offer && (ServiceReviews.sameCompany(current, record.company, record.cnpj) ||
        ServiceReviews.sameCompany(current, offer.supplier, offer.cnpj));
    }) : [];
    const entries = ServiceReviews.entries(related);
    history.innerHTML = entries.length ? entries.map(review => '<article class="review-list-item"><div><strong>' +
      ReviewDisplay.escape(review.recipient) + '</strong><p>' + ReviewDisplay.escape(review.title) +
      '</p>' + ReviewDisplay.stars(review.rating) + ' ' + review.rating + '/5' +
      (review.comment ? '<details><summary>Mais detalhes</summary><p>' + ReviewDisplay.escape(review.comment) +
        '</p></details>' : '') + '</div></article>').join("") : '<p class="review-empty">Ainda não há avaliações.</p>';
  }

  function renderRankings() {
    const best = document.querySelector("[data-review-rank-best]");
    const worst = document.querySelector("[data-review-rank-worst]");
    if (!best || !worst) return;
    const ranking = ServiceReviews.ranking(data().getCases());
    const row = item => '<li class="review-rank-row"><strong>' + ProfileLinks.link(item.name) +
      '</strong><span>' + item.average.toFixed(1).replace('.', ',') + '/5 · ' + item.count + ' aval.</span></li>';
    const empty = '<li class="review-empty">Ainda não há avaliações.</li>';
    best.innerHTML = ranking.length ? ranking.slice(0, 5).map(row).join("") : empty;
    worst.innerHTML = ranking.length ? [...ranking].sort((a, b) => a.average - b.average || b.count - a.count)
      .slice(0, 5).map(row).join("") : empty;
  }

  function renderHome() {
    const host = document.querySelector("[data-home-reviews]");
    if (!host) return;
    const recent = ServiceReviews.entries(data().getCases())
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 3);
    host.innerHTML = recent.length ? recent.map(review => '<article class="home-review-card">' +
      '<strong>' + ReviewDisplay.escape(review.recipient) + '</strong>' +
      ReviewDisplay.stars(review.rating) + '<span>' + review.rating + '/5</span>' +
      '<p>' + ReviewDisplay.escape(review.reviewer) + ' avaliou este serviço.</p>' +
      (review.comment ? '<details><summary>Mais detalhes</summary><p>' +
        ReviewDisplay.escape(review.comment) + '</p></details>' : '') + '</article>').join("") :
      '<p class="review-empty">As avaliações aparecerão após a conclusão dos serviços.</p>';
  }

  function render() {
    if (!data()) return;
    renderReminder();
    renderPage();
    renderRankings();
    renderHome();
  }

  function init() {
    const header = document.querySelector(".site-header");
    if (header) {
      const updateHeaderHeight = () => document.documentElement.style.setProperty(
        "--review-header-height", header.getBoundingClientRect().height + "px");
      updateHeaderHeight();
      if ("ResizeObserver" in window) new ResizeObserver(updateHeaderHeight).observe(header);
      else window.addEventListener("resize", updateHeaderHeight);
    }
    const panel = document.querySelectorAll(".nav-menu-panel")[1];
    if (panel) {
      const link = document.createElement("a");
      link.href = data().pageUrl("avaliacoes.html");
      link.textContent = "Avaliações de serviços";
      panel.append(link);
    }
    document.addEventListener("click", event => {
      const button = event.target.closest("[data-review-open]");
      if (button) open(button.dataset.reviewOpen, currentRole());
    });
    render();
  }

  window.ServiceReviewsUi = { openCompletion: id => open(id, "publicador", true) };
  document.addEventListener("DOMContentLoaded", init);
  document.addEventListener("batevolta:reviews-updated", render);
  window.addEventListener("storage", event => {
    if (event.key === data()?.caseStoreKey) setTimeout(render, 0);
  });
})();
