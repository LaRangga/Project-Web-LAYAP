/**
 * GYRO — Create Account Controller (Figma node 6:2)
 * Validates input matching api/register.php rules, calls POST api/register.php
 * when live PHP backend is available, then routes to owner-choose-role.html.
 */

(function () {
  'use strict';

  const form = document.getElementById('ownerRegisterForm');
  const fullNameInput = document.getElementById('regFullName');
  const emailInput = document.getElementById('regEmail');
  const passwordInput = document.getElementById('regPassword');
  const confirmInput = document.getElementById('regConfirmPassword');
  const submitBtn = document.getElementById('btnRegisterSubmit');
  const alertBox = document.getElementById('registerAlert');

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

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert();

      const fullName = (fullNameInput.value || '').trim();
      const email = (emailInput.value || '').trim().toLowerCase();
      const password = passwordInput.value || '';
      const confirmPassword = confirmInput.value || '';

      if (!fullName) {
        showAlert('Full name is required.', 'error');
        fullNameInput.focus();
        return;
      }

      if (fullName.length > 150) {
        showAlert('Full name must be at most 150 characters.', 'error');
        fullNameInput.focus();
        return;
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAlert('Please enter a valid email address.', 'error');
        emailInput.focus();
        return;
      }

      if (password.length < 8) {
        showAlert('Password must be at least 8 characters.', 'error');
        passwordInput.focus();
        return;
      }

      if (password.length > 72) {
        showAlert('Password must be at most 72 characters.', 'error');
        passwordInput.focus();
        return;
      }

      if (password !== confirmPassword) {
        showAlert('Password and Confirm Password do not match.', 'error');
        confirmInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';

      try {
        const res = await window.GyroAPI.apiFetch('api/register.php', {
          method: 'POST',
          body: {
            full_name: fullName,
            email: email,
            password: password,
            phone: ''
          }
        });

        if (res.reachable && !res.ok) {
          showAlert(res.message || 'Registration failed.', 'error');
          return;
        }

        // Save pending registration profile so Choose Role can complete onboarding
        const pendingUser = {
          id: (res.data && res.data.id) || 'user-' + Date.now(),
          full_name: fullName,
          email: email,
          phone: '',
          role: 'owner',
          status: 'active',
          created_at: new Date().toISOString().slice(0, 10)
        };

        try {
          window.sessionStorage.setItem('gyro_pending_registration', JSON.stringify(pendingUser));
        } catch (err) {
          // Ignore sessionStorage restrictions
        }

        const state = window.GyroAPI.loadState();
        const exists = (state.users || []).some(function (u) {
          return String(u.email || '').toLowerCase() === email;
        });
        if (!exists) {
          state.users.unshift(pendingUser);
        }
        state.session = pendingUser;
        window.GyroAPI.saveState(state);

        showAlert(
          res.reachable ? 'Account created! Redirecting to role selection...' : 'Account saved (Preview Mode)! Choosing role...',
          'success'
        );

        window.setTimeout(function () {
          window.location.href = 'owner-choose-role.html';
        }, 450);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  }
})();
