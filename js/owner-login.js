/**
 * GYRO — Owner & Admin Login Page Controller
 * Connects to POST api/login.php (with preview fallback when PHP is inactive).
 */

(function () {
  'use strict';

  const form = document.getElementById('ownerLoginForm');
  const emailInput = document.getElementById('loginEmail');
  const passwordInput = document.getElementById('loginPassword');
  const rememberCheck = document.getElementById('rememberMe');
  const submitBtn = document.getElementById('btnLoginSubmit');
  const alertBox = document.getElementById('loginAlert');

  const forgotLink = document.getElementById('forgotPasswordLink');
  const forgotModal = document.getElementById('forgotModal');
  const resetEmailInput = document.getElementById('resetEmail');
  const btnSendReset = document.getElementById('btnSendReset');

  const btnDemoOwner = document.getElementById('btnDemoOwner');
  const btnDemoAdmin = document.getElementById('btnDemoAdmin');

  // Restore remembered email if stored
  try {
    const savedEmail = window.localStorage.getItem('gyro_remembered_email');
    if (savedEmail && emailInput) {
      emailInput.value = savedEmail;
      if (rememberCheck) rememberCheck.checked = true;
    }
  } catch (e) {
    // Ignore
  }

  function showAlert(msg, type) {
    if (!alertBox) return;
    alertBox.textContent = msg;
    alertBox.className = 'auth-alert is-visible auth-alert--' + (type || 'error');
  }

  function clearAlert() {
    if (!alertBox) return;
    alertBox.textContent = '';
    alertBox.className = 'auth-alert';
  }

  // Show notice if redirected from restricted Admin route
  const queryParams = new URLSearchParams(window.location.search);
  if (queryParams.get('required') === 'admin') {
    showAlert('Admin access required. Sign in with an admin email (e.g. admin@gyro.id).', 'info');
  }

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert();

      const email = (emailInput.value || '').trim();
      const password = passwordInput.value || '';

      if (!email || email.indexOf('@') === -1) {
        showAlert('Please enter a valid email address.', 'error');
        emailInput.focus();
        return;
      }

      if (!password) {
        showAlert('Password is required.', 'error');
        passwordInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const res = await window.GyroAPI.login(email, password);

        if (!res.ok) {
          showAlert(res.message || 'Invalid email or password.', 'error');
          return;
        }

        try {
          if (rememberCheck && rememberCheck.checked) {
            window.localStorage.setItem('gyro_remembered_email', email);
          } else {
            window.localStorage.removeItem('gyro_remembered_email');
          }
        } catch (err) {
          // Ignore storage errors
        }

        const role = (res.data && res.data.role) || 'owner';

        if (role === 'finder') {
          showAlert('Signed in as Restaurant Finder. Redirecting...', 'info');
          window.setTimeout(function () {
            window.location.href = 'finder-coming-soon.html';
          }, 450);
          return;
        }

        showAlert(res.message || 'Signed in successfully! Redirecting...', 'success');

        window.setTimeout(function () {
          if (role === 'admin') {
            window.location.href = 'admin-dashboard.html';
          } else {
            window.location.href = 'owner-dashboard.html';
          }
        }, 450);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
      }
    });
  }

  // Quick preview buttons for testing without backend
  if (btnDemoOwner) {
    btnDemoOwner.addEventListener('click', function () {
      const state = window.GyroAPI.loadState();
      if (!state.session) {
        state.session = {
          id: 'owner-preview-001',
          email: 'owner@gyro.id',
          full_name: 'Restaurant Owner',
          phone: '',
          role: 'owner'
        };
      }
      window.GyroAPI.saveState(state);
      window.location.href = 'owner-dashboard.html';
    });
  }

  if (btnDemoAdmin) {
    btnDemoAdmin.addEventListener('click', function () {
      const state = window.GyroAPI.loadState();
      state.session = {
        id: 'admin-preview-001',
        email: 'admin@gyro.id',
        full_name: 'GYRO System Admin',
        phone: '',
        role: 'admin'
      };
      window.GyroAPI.saveState(state);
      window.location.href = 'admin-dashboard.html';
    });
  }

  // Forgot password modal
  if (forgotLink && forgotModal) {
    forgotLink.addEventListener('click', function (e) {
      e.preventDefault();
      if (resetEmailInput && emailInput && emailInput.value) {
        resetEmailInput.value = emailInput.value;
      }
      forgotModal.classList.add('is-open');
    });

    forgotModal.addEventListener('click', function (e) {
      if (e.target === forgotModal || e.target.hasAttribute('data-close-forgot')) {
        forgotModal.classList.remove('is-open');
      }
    });
  }

  if (btnSendReset) {
    btnSendReset.addEventListener('click', function () {
      const targetEmail = (resetEmailInput && resetEmailInput.value || '').trim();
      if (!targetEmail || targetEmail.indexOf('@') === -1) {
        window.GyroAPI.showToast('Please enter a valid email address first.', 'warning');
        return;
      }
      forgotModal.classList.remove('is-open');
      window.GyroAPI.showToast(
        'Password reset request recorded for ' + targetEmail,
        'success'
      );
    });
  }
})();
