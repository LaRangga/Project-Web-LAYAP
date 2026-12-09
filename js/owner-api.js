/**
 * GYRO — Shared API Client, Session Helper, UI Utilities & Clean Local Store
 * Starts completely empty (no dummy data). Connects directly to /api/*.php
 * when running on a PHP server, or persists user-created data locally in Preview Mode.
 */

(function (window) {
  'use strict';

  const LEGACY_STORAGE_KEY = 'gyro_owner_admin_state_v1';
  const STORAGE_KEY = 'gyro_owner_admin_state_v2';

  const DEFAULT_STATE = {
    mode: 'demo',
    session: null,
    activeRestaurantId: null,
    restaurants: [],
    menus: [],
    reservations: [],
    users: [],
    reviews: [],
    notifications: []
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      // Remove legacy dummy-seeded storage key once
      if (window.localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = deepClone(DEFAULT_STATE);
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      return Object.assign(deepClone(DEFAULT_STATE), parsed);
    } catch (e) {
      return deepClone(DEFAULT_STATE);
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      showToast('Browser storage is full. Please upload smaller photos.', 'warning');
      return false;
    }
  }

  function clearLocalState() {
    const fresh = deepClone(DEFAULT_STATE);
    saveState(fresh);
    return fresh;
  }

  function resolveApiUrl(endpoint) {
    if (
      typeof endpoint === 'string' &&
      endpoint.indexOf('api/') === 0 &&
      window.location.pathname.indexOf('/pages/') !== -1
    ) {
      return '../' + endpoint;
    }
    return endpoint;
  }

  /**
   * Low-level fetch wrapper against /api/*.php
   * Returns { ok, reachable, status, data, message }
   */
  async function apiFetch(endpoint, options) {
    const resolvedEndpoint = resolveApiUrl(endpoint);
    const opts = Object.assign(
      {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json'
        }
      },
      options || {}
    );

    if (opts.body && typeof opts.body !== 'string') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }

    try {
      const res = await fetch(resolvedEndpoint, opts);
      const text = await res.text();

      if (text.trim().startsWith('<?php') || text.trim().startsWith('<')) {
        return { ok: false, reachable: false, status: res.status, message: 'PHP backend is inactive' };
      }

      const json = JSON.parse(text);
      return {
        ok: Boolean(json && json.success),
        reachable: true,
        status: res.status,
        data: json ? json.data : null,
        message: json ? json.message : ''
      };
    } catch (err) {
      return { ok: false, reachable: false, status: 0, message: err.message || 'Network error' };
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateShort(isoDate) {
    if (!isoDate) return '-';
    const parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return day + ' ' + (months[mIdx] || parts[1]) + ' ' + parts[0];
  }

  function formatTodayLong() {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    } catch (e) {
      return new Date().toDateString();
    }
  }

  function formatCurrency(amount) {
    const num = Number(amount) || 0;
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function mapReservationStatusLabel(status) {
    switch (String(status || '').toLowerCase()) {
      case 'confirmed':
      case 'accepted':
        return { label: 'Accepted', cls: 'tag--accepted' };
      case 'pending':
        return { label: 'Pending', cls: 'tag--pending' };
      case 'rejected':
        return { label: 'Rejected', cls: 'tag--rejected' };
      case 'cancelled':
        return { label: 'Cancelled', cls: 'tag--cancelled' };
      default:
        return { label: status || 'Unknown', cls: 'tag--inactive' };
    }
  }

  function showToast(message, type) {
    let container = document.getElementById('gyroToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'gyroToastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' toast--' + type : '');
    toast.textContent = message;
    container.appendChild(toast);

    window.setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 3200);
  }

  function initSidebarShell(options) {
    const opts = options || {};
    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const toggleBtn = document.getElementById('mobileMenuBtn');

    function closeDrawer() {
      if (sidebar) sidebar.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
    }

    if (toggleBtn && sidebar && backdrop) {
      toggleBtn.addEventListener('click', function () {
        sidebar.classList.toggle('is-open');
        backdrop.classList.toggle('is-open');
      });
      backdrop.addEventListener('click', closeDrawer);
    }

    const logoutBtn = document.getElementById('btnLogout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function (e) {
        e.preventDefault();
        await apiFetch('api/logout.php', { method: 'POST' });
        const state = loadState();
        state.session = null;
        saveState(state);
        showToast('Signed out successfully.', 'success');
        window.setTimeout(function () {
          window.location.href = 'owner-login.html';
        }, 450);
      });
    }

    const profileBtn = document.getElementById('btnProfile');
    if (profileBtn) {
      profileBtn.addEventListener('click', function () {
        closeDrawer();
        openProfileModal(opts.onNotificationsUpdated);
      });
    }

    checkLiveSession().then(function (liveInfo) {
      const modeEl = document.getElementById('modeIndicator');
      if (modeEl) {
        if (liveInfo.reachable) {
          modeEl.innerHTML = '<span class="mode-dot"></span> Live API';
        } else {
          modeEl.innerHTML = '<span class="mode-dot mode-dot--demo"></span> Preview Mode';
        }
      }
      if (typeof opts.onSessionChecked === 'function') {
        opts.onSessionChecked(liveInfo);
      }
    });
  }

  async function checkLiveSession() {
    const res = await apiFetch('api/session_check.php', { method: 'GET' });
    const state = loadState();
    if (res.reachable) {
      state.mode = 'live';
      if (res.ok && res.data) {
        state.session = Object.assign({}, state.session || {}, {
          id: res.data.user_id,
          email: res.data.email,
          role: res.data.role
        });
      }
      saveState(state);
    }
    return res;
  }

  async function fetchNotifications() {
    const live = await apiFetch('api/notifications.php', { method: 'GET' });
    if (live.reachable && live.ok && Array.isArray(live.data)) {
      return { source: 'live', items: live.data };
    }
    const state = loadState();
    return { source: 'local', items: state.notifications || [] };
  }

  async function markNotificationRead(notificationId) {
    const live = await apiFetch('api/mark_notification_read.php', {
      method: 'PATCH',
      body: { notification_id: notificationId }
    });
    if (live.reachable && live.ok) {
      return true;
    }
    const state = loadState();
    const item = (state.notifications || []).find(function (n) {
      return n.id === notificationId;
    });
    if (item) {
      item.is_read = true;
      saveState(state);
    }
    return true;
  }

  async function openProfileModal(onUpdated) {
    let overlay = document.getElementById('gyroProfileModal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'gyroProfileModal';
      overlay.className = 'modal-overlay';
      overlay.innerHTML =
        '<div class="modal-dialog">' +
        '  <div class="modal-header">' +
        '    <h3 class="modal-title">Account &amp; Notifications</h3>' +
        '    <button type="button" class="modal-close" data-close-profile>&times;</button>' +
        '  </div>' +
        '  <div class="modal-body" id="gyroProfileModalBody"></div>' +
        '  <div class="modal-footer">' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnClearLocalData">Clear Local Data</button>' +
        '    <button type="button" class="btn btn-primary btn-sm" data-close-profile>Close</button>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(overlay);

      overlay.addEventListener('click', function (e) {
        if (e.target === overlay || e.target.hasAttribute('data-close-profile')) {
          overlay.classList.remove('is-open');
        }
      });

      const clearBtn = overlay.querySelector('#btnClearLocalData');
      clearBtn.addEventListener('click', function () {
        clearLocalState();
        showToast('All local data has been cleared.', 'success');
        window.location.reload();
      });
    }

    const state = loadState();
    const session = state.session || {
      full_name: 'Not signed in',
      email: '-',
      phone: '-',
      role: '-'
    };
    const notifResult = await fetchNotifications();
    const unreadCount = notifResult.items.filter(function (n) {
      return !n.is_read;
    }).length;

    const notifHtml = notifResult.items.length
      ? notifResult.items
          .map(function (n) {
            return (
              '<div class="notif-item ' +
              (n.is_read ? '' : 'is-unread') +
              '">' +
              '  <div>' +
              '    <div style="font-weight:600;color:#101828;font-size:13px;">' +
              escapeHtml(n.title || 'Notification') +
              '</div>' +
              '    <div style="color:#4a5565;font-size:13px;margin-top:2px;">' +
              escapeHtml(n.message || n.body || '') +
              '</div>' +
              '    <div style="color:#99a1af;font-size:11px;margin-top:4px;">' +
              escapeHtml(n.created_at || '') +
              '</div>' +
              '  </div>' +
              (n.is_read
                ? '<span class="tag tag--inactive">Read</span>'
                : '<button type="button" class="btn btn-secondary btn-sm" data-mark-read="' +
                  escapeHtml(n.id) +
                  '">Mark read</button>') +
              '</div>'
            );
          })
          .join('')
      : '<div class="empty-state" style="padding:16px;">No notifications yet.</div>';

    const bodyEl = overlay.querySelector('#gyroProfileModalBody');
    bodyEl.innerHTML =
      '<div class="detail-kv-grid">' +
      '  <div><div class="detail-kv-label">Name</div><div class="detail-kv-value">' +
      escapeHtml(session.full_name || '-') +
      '</div></div>' +
      '  <div><div class="detail-kv-label">Role</div><div class="detail-kv-value" style="text-transform:uppercase;">' +
      escapeHtml(session.role || '-') +
      '</div></div>' +
      '  <div><div class="detail-kv-label">Email</div><div class="detail-kv-value">' +
      escapeHtml(session.email || '-') +
      '</div></div>' +
      '  <div><div class="detail-kv-label">Phone</div><div class="detail-kv-value">' +
      escapeHtml(session.phone || '-') +
      '</div></div>' +
      '</div>' +
      '<div style="border-top:0.8px solid #e5e7eb;padding-top:16px;">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
      '    <strong style="font-size:14px;color:#101828;">Notifications (' +
      unreadCount +
      ' unread)</strong>' +
      '    <span style="font-size:11px;color:#99a1af;">Source: ' +
      notifResult.source.toUpperCase() +
      '</span>' +
      '  </div>' +
      '  <div style="display:flex;flex-direction:column;gap:8px;">' +
      notifHtml +
      '</div>' +
      '</div>';

    bodyEl.querySelectorAll('[data-mark-read]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const id = btn.getAttribute('data-mark-read');
        await markNotificationRead(id);
        showToast('Notification marked as read.', 'success');
        openProfileModal(onUpdated);
        if (typeof onUpdated === 'function') onUpdated();
      });
    });

    overlay.classList.add('is-open');
  }

  const GyroAPI = {
    loadState: loadState,
    saveState: saveState,
    clearLocalState: clearLocalState,
    apiFetch: apiFetch,
    escapeHtml: escapeHtml,
    formatDateShort: formatDateShort,
    formatTodayLong: formatTodayLong,
    formatCurrency: formatCurrency,
    mapReservationStatusLabel: mapReservationStatusLabel,
    showToast: showToast,
    initSidebarShell: initSidebarShell,

    async login(email, password) {
      const live = await apiFetch('api/login.php', {
        method: 'POST',
        body: { email: email, password: password }
      });

      if (live.reachable) {
        if (live.ok && live.data) {
          const state = loadState();
          state.mode = 'live';
          state.session = live.data;
          saveState(state);
        }
        return live;
      }

      const normalized = String(email || '').trim().toLowerCase();
      const state = loadState();
      const existing = (state.users || []).find(function (u) {
        return String(u.email || '').toLowerCase() === normalized;
      });

      const isAdmin = normalized.indexOf('admin') !== -1;
      const userObj = existing || {
        id: (isAdmin ? 'admin-' : 'owner-') + Date.now(),
        email: normalized,
        full_name: isAdmin ? 'GYRO System Admin' : normalized.split('@')[0] || 'Restaurant Owner',
        phone: '',
        role: isAdmin ? 'admin' : 'owner',
        status: 'active',
        created_at: new Date().toISOString().slice(0, 10)
      };

      if (!existing && !isAdmin) {
        state.users.unshift(userObj);
      }
      state.mode = 'demo';
      state.session = userObj;
      saveState(state);

      return {
        ok: true,
        reachable: false,
        status: 200,
        data: userObj,
        message: 'Signed in successfully (Preview Mode).'
      };
    },

    async updateReservationStatus(reservationId, newStatus, ownerNotes) {
      const live = await apiFetch('api/update_reservation_status.php', {
        method: 'PATCH',
        body: {
          reservation_id: reservationId,
          status: newStatus,
          owner_response_notes: ownerNotes || null
        }
      });

      const state = loadState();
      const target = state.reservations.find(function (r) {
        return r.id === reservationId;
      });
      if (target) {
        target.status = newStatus;
        target.owner_response_notes = ownerNotes || '';
        saveState(state);
      }

      if (live.reachable) {
        return live;
      }

      return {
        ok: true,
        reachable: false,
        status: 200,
        data: target ? [target] : [],
        message:
          newStatus === 'confirmed'
            ? 'Reservation accepted.'
            : 'Reservation rejected.'
      };
    },

    async fetchReservations() {
      const live = await apiFetch('api/reservations.php', { method: 'GET' });
      if (live.reachable && live.ok && Array.isArray(live.data)) {
        const state = loadState();
        state.mode = 'live';
        state.reservations = live.data;
        saveState(state);
        return { source: 'live', items: live.data };
      }
      const state = loadState();
      return { source: 'local', items: state.reservations || [], error: live.message };
    },

    async fetchRestaurants() {
      const live = await apiFetch('api/owner_restaurants.php', { method: 'GET' });
      const state = loadState();
      if (live.reachable && live.ok && Array.isArray(live.data)) {
        const items = live.data.map(function (row) {
          return {
            id: row.id,
            owner_id: row.owner_id,
            name: row.name || '',
            cuisine_type: row.cuisine_type || '',
            description: row.description || '',
            address: row.address || '',
            phone: row.contact_phone || '',
            email: row.contact_email || '',
            total_seats: Number(row.estimated_seat_capacity || 0),
            available_seats: Number(row.estimated_available_seats || 0),
            max_seats_per_reservation: Number(row.max_seats_per_reservation || 6),
            max_duration_minutes: Number(row.max_duration_minutes || 120),
            grace_period_minutes: Number(row.grace_period_minutes || 15),
            rules: row.reservation_rules || '',
            status: row.status || 'active',
            created_at: row.created_at || '',
            main_photo: row.logo_url || '',
            photos: [],
            stats: { total_reservations: 0, this_month: 0, average_rating: 0, reviews_count: 0 }
          };
        });
        return { source: 'live', items: items };
      }
      return { source: 'local', items: state.restaurants || [], error: live.message };
    },

    async fetchMenus(restaurantId) {
      const live = await apiFetch('api/menus.php?restaurant_id=' + encodeURIComponent(restaurantId), {
        method: 'GET'
      });
      const state = loadState();
      if (live.reachable && live.ok && Array.isArray(live.data)) {
        return { source: 'live', items: live.data };
      }
      const filtered = (state.menus || []).filter(function (m) {
        return Number(m.restaurant_id) === Number(restaurantId);
      });
      return { source: 'local', items: filtered };
    },

    async fetchReviews(restaurantId) {
      if (restaurantId) {
        const live = await apiFetch(
          'api/reviews.php?restaurant_id=' + encodeURIComponent(restaurantId),
          { method: 'GET' }
        );
        if (live.reachable && live.ok && Array.isArray(live.data)) {
          return { source: 'live', items: live.data };
        }
      }
      const state = loadState();
      const items = restaurantId
        ? (state.reviews || []).filter(function (r) {
            return Number(r.restaurant_id) === Number(restaurantId);
          })
        : state.reviews || [];
      return { source: 'local', items: items };
    },

    deleteRestaurant(restaurantId) {
      const targetId = Number(restaurantId);
      const state = loadState();
      const target = (state.restaurants || []).find(function (r) {
        return Number(r.id) === targetId;
      });
      if (!target) return null;

      state.restaurants = (state.restaurants || []).filter(function (r) {
        return Number(r.id) !== targetId;
      });
      state.menus = (state.menus || []).filter(function (m) {
        return Number(m.restaurant_id) !== targetId;
      });
      state.reservations = (state.reservations || []).filter(function (r) {
        return Number(r.restaurant_id) !== targetId;
      });
      state.reviews = (state.reviews || []).filter(function (rev) {
        return Number(rev.restaurant_id) !== targetId;
      });

      if (Number(state.activeRestaurantId) === targetId) {
        state.activeRestaurantId = state.restaurants.length ? state.restaurants[0].id : null;
      }

      saveState(state);
      return target;
    }
  };

  window.GyroAPI = GyroAPI;
})(window);
