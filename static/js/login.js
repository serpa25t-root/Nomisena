/* NOMISENA login interactions (progressive enhancement) */
(function () {
  const toggle = document.getElementById('togglePassword');
  const pwd = document.getElementById('id_password');
  if (toggle && pwd) {
    toggle.addEventListener('click', function () {
      const show = pwd.type === 'password';
      pwd.type = show ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
      toggle.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
  }

  const form = document.querySelector('.ns-form');
  const submit = document.getElementById('loginSubmit');
  if (form && submit) {
    form.addEventListener('submit', function () {
      if (form.checkValidity()) {
        submit.classList.add('is-loading');
        submit.disabled = true;
      }
    });
  }
})();
