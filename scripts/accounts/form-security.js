/* Visibilidade da senha e verificação de demonstração do formulário de acesso. */
(function createAccountFormSecurity(root) {
  "use strict";

  function initialize(form) {
    const password = form.elements.password;
    const confirmation = form.elements.confirm;
    const humanCheck = form.elements.humanCheck;
    const toggle = form.querySelector(".account-password-toggle");
    let signupMode = null;

    /* Apenas o primeiro campo pode ter a visibilidade alterada. */
    function showPassword(visible) {
      password.type = visible ? "text" : "password";
      const label = visible ? "Ocultar senha" : "Mostrar senha";
      toggle.textContent = visible ? "Ocultar" : "Mostrar";
      toggle.setAttribute("aria-label", label);
    }

    toggle.addEventListener("click", () => {
      showPassword(password.type === "password");
    });

    function setSignupMode(isSignup) {
      if (signupMode !== null && signupMode !== isSignup) {
        // Evita revelar uma senha digitada no login ao trocar para cadastro.
        password.value = "";
        confirmation.value = "";
        humanCheck.checked = false;
      }
      signupMode = isSignup;
      toggle.hidden = !isSignup;
      showPassword(isSignup);
      confirmation.type = "password";
    }

    return { setSignupMode };
  }

  root.BateVoltaAccountSecurity = { initialize };
})(globalThis);
