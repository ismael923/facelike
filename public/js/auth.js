// public/js/auth.js
// Gere les formulaires de connexion et d'inscription

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const errorBox = document.getElementById('form-error');
  const passwordInput = document.getElementById('login-password');
  const passwordToggle = document.getElementById('login-password-toggle');

  passwordToggle?.addEventListener('click', () => {
    const isVisible = passwordInput.type === 'text';
    passwordInput.type = isVisible ? 'password' : 'text';
    passwordToggle.classList.toggle('is-visible', !isVisible);
    passwordToggle.setAttribute('aria-label', isVisible ? 'Afficher le mot de passe' : 'Masquer le mot de passe');
    passwordToggle.title = isVisible ? 'Afficher le mot de passe' : 'Masquer le mot de passe';
  });

  function showError(message) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.classList.add('show');
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox?.classList.remove('show');
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      const data = await api.post('/api/auth/login', { email, password });
      submitBtn.disabled = false;

      if (data.success) {
        window.location.href = '/index.html';
      } else {
        showError(data.message || 'Connexion impossible.');
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox?.classList.remove('show');
      const submitBtn = registerForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;

      const fullname = document.getElementById('register-fullname').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;
      const confirmPassword = document.getElementById('register-confirm').value;

      const data = await api.post('/api/auth/register', { fullname, email, password, confirmPassword });
      submitBtn.disabled = false;

      if (data.success) {
        window.location.href = '/index.html';
      } else {
        showError(data.message || 'Inscription impossible.');
      }
    });
  }
});
