/**
 * GYRO — My Restaurant Page Controller
 * Handles restaurant profile display, status switching (ACTIVE/FULL/INACTIVE),
 * photo lightbox, Manage Menu modal, and Reviews preview.
 */

(function () {
  'use strict';

  let selectedStatus = 'active';

  const emptyStateEl = document.getElementById('restaurantEmptyState');
  const contentGridEl = document.getElementById('restaurantContentGrid');
  const switcher = document.getElementById('restaurantSwitcher');
  const heroImg = document.getElementById('restHeroImg');
  const restName = document.getElementById('restName');
  const restCuisine = document.getElementById('restCuisine');
  const restDescription = document.getElementById('restDescription');
  const restAddress = document.getElementById('restAddress');
  const restPhone = document.getElementById('restPhone');
  const restEmail = document.getElementById('restEmail');
  const restTotalSeats = document.getElementById('restTotalSeats');
  const restAvailableSeats = document.getElementById('restAvailableSeats');
  const restPhotoStrip = document.getElementById('restPhotoStrip');

  const statusOptionBtns = document.querySelectorAll('[data-status-option]');
  const currentStatusDot = document.getElementById('currentStatusDot');
  const currentStatusText = document.getElementById('currentStatusText');
  const btnUpdateStatus = document.getElementById('btnUpdateStatus');

  const qStatTotal = document.getElementById('qStatTotal');
  const qStatMonth = document.getElementById('qStatMonth');
  const qStatRating = document.getElementById('qStatRating');
  const btnViewReviews = document.getElementById('btnViewReviews');

  // Modals
  const menuModal = document.getElementById('menuModal');
  const btnManageMenu = document.getElementById('btnManageMenu');
  const addMenuForm = document.getElementById('addMenuForm');
  const menuItemsList = document.getElementById('menuItemsList');

  const reviewsModal = document.getElementById('reviewsModal');
  const reviewsModalBody = document.getElementById('reviewsModalBody');

  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImage = document.getElementById('lightboxImage');

  const btnDeleteRestaurant = document.getElementById('btnDeleteRestaurant');
  const deleteRestModal = document.getElementById('deleteRestaurantModal');
  const deleteRestConfirmText = document.getElementById('deleteRestConfirmText');
  const btnConfirmDeleteRest = document.getElementById('btnConfirmDeleteRest');

  function getActiveRestaurant(state) {
    const found = state.restaurants.find(function (r) {
      return Number(r.id) === Number(state.activeRestaurantId);
    });
    return found || state.restaurants[0];
  }

  function applyStatusSelectionUI(status) {
    selectedStatus = status;
    statusOptionBtns.forEach(function (btn) {
      const val = btn.getAttribute('data-status-option');
      btn.classList.toggle('is-selected', val === status);
    });
  }

  function applyCurrentStatusBanner(status) {
    const upper = String(status || 'active').toUpperCase();
    if (currentStatusText) {
      currentStatusText.textContent = 'Currently: ' + upper;
    }
    if (currentStatusDot) {
      currentStatusDot.className = 'status-dot status-dot--lg status-dot--' + (status || 'active');
    }
  }

  function renderSwitcher(state, active) {
    if (!switcher) return;
    const esc = window.GyroAPI.escapeHtml;
    switcher.innerHTML = state.restaurants
      .map(function (r) {
        return (
          '<option value="' + esc(r.id) + '"' +
          (Number(r.id) === Number(active.id) ? ' selected' : '') +
          '>' + esc(r.name) + '</option>'
        );
      })
      .join('');
  }

  function renderRestaurant() {
    const state = window.GyroAPI.loadState();
    const rest = getActiveRestaurant(state);

    if (!rest) {
      if (emptyStateEl) emptyStateEl.style.display = 'block';
      if (contentGridEl) contentGridEl.style.display = 'none';
      if (switcher) switcher.style.display = 'none';
      return;
    }

    if (emptyStateEl) emptyStateEl.style.display = 'none';
    if (contentGridEl) contentGridEl.style.display = '';
    if (switcher) switcher.style.display = state.restaurants.length > 0 ? '' : 'none';

    renderSwitcher(state, rest);

    if (heroImg) {
      heroImg.src = rest.main_photo || '../assets/owner/photo-placeholder.png';
      heroImg.style.objectFit = rest.main_photo ? 'cover' : 'contain';
    }
    if (restName) restName.textContent = rest.name;
    if (restCuisine) restCuisine.textContent = rest.cuisine_type || '-';
    if (restDescription) restDescription.textContent = rest.description || '-';
    if (restAddress) restAddress.textContent = rest.address || '-';
    if (restPhone) restPhone.textContent = rest.phone || '-';
    if (restEmail) restEmail.textContent = rest.email || '-';
    if (restTotalSeats) restTotalSeats.textContent = (rest.total_seats || 0) + ' seats total';
    if (restAvailableSeats) {
      restAvailableSeats.textContent = (rest.available_seats || 0) + ' currently available';
    }

    const photos = rest.photos && rest.photos.length ? rest.photos : [];

    if (restPhotoStrip) {
      const esc = window.GyroAPI.escapeHtml;
      if (photos.length) {
        restPhotoStrip.innerHTML = photos
          .slice(0, 4)
          .map(function (src, idx) {
            return (
              '<button type="button" class="photo-thumb" data-photo="' + esc(src) + '">' +
              '  <img src="' + esc(src) + '" alt="Restaurant photo ' + (idx + 1) + '">' +
              '</button>'
            );
          })
          .join('');
      } else {
        restPhotoStrip.innerHTML =
          '<p style="grid-column:1 / -1;margin:0;color:#99a1af;font-size:13px;">No additional photos uploaded yet.</p>';
      }
    }

    applyStatusSelectionUI(rest.status || 'active');
    applyCurrentStatusBanner(rest.status || 'active');

    const stats = rest.stats || {
      total_reservations: 0,
      this_month: 0,
      average_rating: 0,
      reviews_count: 0
    };
    if (qStatTotal) qStatTotal.textContent = String(stats.total_reservations || 0);
    if (qStatMonth) qStatMonth.textContent = String(stats.this_month || 0);
    if (qStatRating) {
      qStatRating.textContent = stats.reviews_count > 0 ? '★ ' + stats.average_rating : '—';
    }
    if (btnViewReviews) btnViewReviews.textContent = String(stats.reviews_count || 0);
  }

  async function renderMenuModal() {
    const state = window.GyroAPI.loadState();
    const rest = getActiveRestaurant(state);
    if (!rest) return;

    const result = await window.GyroAPI.fetchMenus(rest.id);
    const items = result.items || [];
    const esc = window.GyroAPI.escapeHtml;

    if (!items.length) {
      menuItemsList.innerHTML =
        '<div class="empty-state" style="padding:20px;">No menu items added for this restaurant yet.</div>';
      return;
    }

    menuItemsList.innerHTML = items
      .map(function (item) {
        const isAvail = item.available !== false && item.is_available !== false;
        return (
          '<div class="menu-item-row">' +
          '  <div>' +
          '    <div class="menu-item-name">' + esc(item.name) + '</div>' +
          '    <div class="menu-item-meta">' + esc(item.category || 'General') + ' &middot; ' +
          (isAvail ? 'Available' : 'Sold Out') +
          '    </div>' +
          '  </div>' +
          '  <div class="action-group">' +
          '    <span class="menu-item-price">' + esc(window.GyroAPI.formatCurrency(item.price)) + '</span>' +
          '    <button type="button" class="btn btn-secondary btn-sm" data-toggle-menu="' + esc(item.id) + '">' +
          (isAvail ? 'Mark Sold Out' : 'Set Available') +
          '    </button>' +
          '    <button type="button" class="btn btn-ghost-red btn-sm" data-delete-menu="' + esc(item.id) + '">Remove</button>' +
          '  </div>' +
          '</div>'
        );
      })
      .join('');
  }

  async function openReviewsModal() {
    const state = window.GyroAPI.loadState();
    const rest = getActiveRestaurant(state);
    if (!rest) return;

    const result = await window.GyroAPI.fetchReviews(rest.id);
    const reviews = result.items || [];
    const esc = window.GyroAPI.escapeHtml;

    reviewsModalBody.innerHTML = reviews.length
      ? reviews
          .map(function (rev) {
            const stars = '★'.repeat(Math.max(1, Math.min(5, Number(rev.rating) || 5)));
            return (
              '<div style="border:0.8px solid #e5e7eb;padding:14px 16px;">' +
              '  <div style="display:flex;justify-content:space-between;align-items:center;">' +
              '    <strong style="color:#101828;">' + esc(rev.customer_name || 'Customer') + '</strong>' +
              '    <span style="color:#f0b100;font-weight:700;">' + stars + ' (' + esc(rev.rating) + '/5)</span>' +
              '  </div>' +
              '  <p style="margin:6px 0 4px;color:#4a5565;">' + esc(rev.comment || 'No comment.') + '</p>' +
              '  <span style="font-size:12px;color:#99a1af;">' + esc(rev.created_at || '') + '</span>' +
              '</div>'
            );
          })
          .join('')
      : '<div class="empty-state">No reviews for this restaurant yet.</div>';

    reviewsModal.classList.add('is-open');
  }

  // Events
  if (switcher) {
    switcher.addEventListener('change', function () {
      const state = window.GyroAPI.loadState();
      state.activeRestaurantId = Number(switcher.value);
      window.GyroAPI.saveState(state);
      renderRestaurant();
    });
  }

  statusOptionBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyStatusSelectionUI(btn.getAttribute('data-status-option'));
    });
  });

  if (btnUpdateStatus) {
    btnUpdateStatus.addEventListener('click', function () {
      const state = window.GyroAPI.loadState();
      const rest = getActiveRestaurant(state);
      if (!rest) return;

      rest.status = selectedStatus;
      if (selectedStatus === 'full') {
        rest.available_seats = 0;
      } else if (selectedStatus === 'active' && rest.available_seats === 0) {
        rest.available_seats = Math.max(1, Math.floor((rest.total_seats || 40) * 0.45));
      }
      window.GyroAPI.saveState(state);
      renderRestaurant();
      window.GyroAPI.showToast(
        'Restaurant status updated to ' + selectedStatus.toUpperCase() + '.',
        'success'
      );
    });
  }

  if (restPhotoStrip) {
    restPhotoStrip.addEventListener('click', function (e) {
      const thumb = e.target.closest('[data-photo]');
      if (!thumb || !lightboxModal || !lightboxImage) return;
      lightboxImage.src = thumb.getAttribute('data-photo');
      lightboxModal.classList.add('is-open');
    });
  }

  if (lightboxModal) {
    lightboxModal.addEventListener('click', function (e) {
      if (e.target === lightboxModal || e.target.hasAttribute('data-close-lightbox')) {
        lightboxModal.classList.remove('is-open');
      }
    });
  }

  if (btnManageMenu && menuModal) {
    btnManageMenu.addEventListener('click', function () {
      renderMenuModal();
      menuModal.classList.add('is-open');
    });

    menuModal.addEventListener('click', function (e) {
      if (e.target === menuModal || e.target.hasAttribute('data-close-menu')) {
        menuModal.classList.remove('is-open');
      }
    });
  }

  if (addMenuForm) {
    addMenuForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('newMenuName').value.trim();
      const category = document.getElementById('newMenuCategory').value;
      const price = parseInt(document.getElementById('newMenuPrice').value, 10);

      if (!name || isNaN(price) || price <= 0) {
        window.GyroAPI.showToast('Please enter a valid menu item name and price.', 'warning');
        return;
      }

      const state = window.GyroAPI.loadState();
      const rest = getActiveRestaurant(state);
      state.menus.unshift({
        id: Date.now(),
        restaurant_id: rest.id,
        category: category,
        name: name,
        price: price,
        available: true
      });
      window.GyroAPI.saveState(state);
      addMenuForm.reset();
      renderMenuModal();
      window.GyroAPI.showToast('Menu item "' + name + '" added.', 'success');
    });
  }

  if (menuItemsList) {
    menuItemsList.addEventListener('click', function (e) {
      const toggleBtn = e.target.closest('[data-toggle-menu]');
      const deleteBtn = e.target.closest('[data-delete-menu]');
      const state = window.GyroAPI.loadState();

      if (toggleBtn) {
        const id = Number(toggleBtn.getAttribute('data-toggle-menu'));
        const item = state.menus.find(function (m) {
          return Number(m.id) === id;
        });
        if (item) {
          item.available = item.available === false;
          window.GyroAPI.saveState(state);
          renderMenuModal();
        }
      } else if (deleteBtn) {
        const id = Number(deleteBtn.getAttribute('data-delete-menu'));
        state.menus = state.menus.filter(function (m) {
          return Number(m.id) !== id;
        });
        window.GyroAPI.saveState(state);
        renderMenuModal();
        window.GyroAPI.showToast('Menu item removed.', 'success');
      }
    });
  }

  if (btnViewReviews && reviewsModal) {
    btnViewReviews.addEventListener('click', openReviewsModal);
    reviewsModal.addEventListener('click', function (e) {
      if (e.target === reviewsModal || e.target.hasAttribute('data-close-reviews')) {
        reviewsModal.classList.remove('is-open');
      }
    });
  }

  if (btnDeleteRestaurant && deleteRestModal) {
    btnDeleteRestaurant.addEventListener('click', function () {
      const state = window.GyroAPI.loadState();
      const rest = getActiveRestaurant(state);
      if (!rest) return;
      deleteRestConfirmText.innerHTML =
        'Are you sure you want to permanently delete <strong>' +
        window.GyroAPI.escapeHtml(rest.name) +
        '</strong>? All menus and reservations linked to this restaurant will also be removed.';
      deleteRestModal.classList.add('is-open');
    });

    deleteRestModal.addEventListener('click', function (e) {
      if (e.target === deleteRestModal || e.target.hasAttribute('data-close-delete-rest')) {
        deleteRestModal.classList.remove('is-open');
      }
    });
  }

  if (btnConfirmDeleteRest) {
    btnConfirmDeleteRest.addEventListener('click', function () {
      const state = window.GyroAPI.loadState();
      const rest = getActiveRestaurant(state);
      if (!rest) return;
      window.GyroAPI.deleteRestaurant(rest.id);
      deleteRestModal.classList.remove('is-open');
      renderRestaurant();
      window.GyroAPI.showToast('Restaurant "' + rest.name + '" has been deleted.', 'success');
    });
  }

  window.GyroAPI.initSidebarShell({
    onSessionChecked: async function (liveInfo) {
      if (!liveInfo.ok || !liveInfo.data || liveInfo.data.role !== 'owner') {
        window.location.href = 'owner-login.html';
        return;
      }
      const result = await window.GyroAPI.fetchRestaurants();
      const state = window.GyroAPI.loadState();
      if (result.source === 'live') {
        state.restaurants = result.items;
        if (!state.restaurants.some(function (r) { return String(r.id) === String(state.activeRestaurantId); })) {
          state.activeRestaurantId = state.restaurants.length ? state.restaurants[0].id : null;
        }
        window.GyroAPI.saveState(state);
      }
      renderRestaurant();
    }
  });
  renderRestaurant();
})();
