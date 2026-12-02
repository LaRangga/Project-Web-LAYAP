/**
 * GYRO — Choose Role Controller (Figma node 6:95)
 * Allows newly registered user to pick "Find a Restaurant" (finder)
 * or "Manage a Restaurant" (owner) and routes accordingly.
 */

(function () {
  'use strict';

  let selectedRole = 'owner';

  const roleCards = document.querySelectorAll('[data-role]');
  const btnContinue = document.getElementById('btnContinueRole');

  function selectRole(role) {
    selectedRole = role;
    roleCards.forEach(function (card) {
      const isMatch = card.getAttribute('data-role') === role;
      card.classList.toggle('is-selected', isMatch);
      card.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });
  }

  roleCards.forEach(function (card) {
    card.addEventListener('click', function () {
      selectRole(card.getAttribute('data-role'));
    });
  });

  if (btnContinue) {
    btnContinue.addEventListener('click', function () {
      const state = window.GyroAPI.loadState();

      // Apply selected role to the newly registered / active session user
      let pending = null;
      try {
        const raw = window.sessionStorage.getItem('gyro_pending_registration');
        if (raw) pending = JSON.parse(raw);
      } catch (e) {
        // Ignore
      }

      if (pending) {
        pending.role = selectedRole;
        const found = (state.users || []).find(function (u) {
          return u.email === pending.email;
        });
        if (found) found.role = selectedRole;
        state.session = pending;
        window.GyroAPI.saveState(state);
        try {
          window.sessionStorage.removeItem('gyro_pending_registration');
        } catch (e) {
          // Ignore
        }
      } else if (state.session) {
        state.session.role = selectedRole;
        window.GyroAPI.saveState(state);
      }

      if (selectedRole === 'owner') {
        window.GyroAPI.showToast('Restaurant Owner role selected. Set up your restaurant.', 'success');
        window.setTimeout(function () {
          window.location.href = 'owner-create-restaurant.html';
        }, 400);
      } else {
        window.GyroAPI.showToast('Restaurant Finder role selected. Opening notice page...', 'success');
        window.setTimeout(function () {
          window.location.href = 'finder-coming-soon.html';
        }, 350);
      }
    });
  }
})();
