"use strict";

/* Apresentação compartilhada das notas e dos comentários. */
(function (root) {
  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  function stars(rating) {
    const value = Math.max(0, Math.min(5, Math.round(rating)));
    return '<span class="review-stars" role="img" aria-label="' + value + ' de 5 estrelas">' +
      '<span aria-hidden="true">' + "★".repeat(value) + "☆".repeat(5 - value) + '</span></span>';
  }

  function summary(publication) {
    const reviews = root.ServiceReviews.entries([publication]);
    if (!reviews.length) return "";
    return '<section class="case-review-summary" aria-label="Avaliações do serviço">' +
      reviews.map(review => '<div class="case-review-box"><strong>' + escape(review.recipient) +
        '</strong>' + stars(review.rating) + '<span>' + review.rating + '/5</span>' +
        (review.comment ? '<details class="case-review-details"><summary>Mais detalhes</summary><p>' +
          escape(review.comment) + '</p></details>' : "") + '</div>').join("") + '</section>';
  }

  root.ReviewDisplay = { escape, stars, summary };
})(globalThis);
