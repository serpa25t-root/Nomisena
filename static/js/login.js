/* NOMISENA login interactions (progressive enhancement) */
(function () {
  function wireToggle(btn) {
    var id = btn.getAttribute('data-toggle');
    var pwd = id ? document.getElementById(id) : document.getElementById('id_password');
    if (!pwd) return;
    btn.addEventListener('click', function () {
      var show = pwd.type === 'password';
      pwd.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
  }
  var toggle = document.getElementById('togglePassword');
  if (toggle) wireToggle(toggle);
  document.querySelectorAll('[data-toggle]').forEach(wireToggle);

  var form = document.querySelector('.ns-form');
  var submit = document.getElementById('loginSubmit');
  if (form && submit) {
    form.addEventListener('submit', function () {
      if (form.checkValidity()) {
        submit.classList.add('is-loading');
        submit.disabled = true;
      }
    });
  }
})();
