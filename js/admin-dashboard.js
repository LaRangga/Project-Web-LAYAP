/**
 * GYRO — Admin Control Center Controller
 * Manages platform-wide restaurants, reservations, users/owners, and review moderation.
 */

(function () {
  'use strict';

  // Protect Admin Control Center: only allow role === 'admin'
  const initialState = window.GyroAPI.loadState();
  if (!initialState.session || initialState.session.role !== 'admin') {
    window.location.replace('owner-login.html?required=admin');
    return;
  }

  let activeTab = 'overview';
  let pendingDeleteRestId = null;
  let restFilter = 'all';
  let restSearch = '';
  let resvFilter = 'all';
  let resvSearch = '';
  let userFilter = 'all';
  let userSearch = '';

  const pageTitle = document.getElementById('adminPageTitle');
  const pageSubtitle = document.getElementById('adminPageSubtitle');

  const inspectModal = document.getElementById('adminInspectModal');
  const inspectTitle = document.getElementById('adminInspectTitle');
  const inspectBody = document.getElementById('adminInspectBody');

  const adminDeleteModal = document.getElementById('adminDeleteRestModal');
  const adminDeleteText = document.getElementById('adminDeleteRestText');
  const btnConfirmAdminDelete = document.getElementById('btnConfirmAdminDelete');

  const TAB_META = {
    overview: {
      title: 'Admin Control Center',
      subtitle: 'Platform-wide oversight for GYRO restaurants, reservations, users, and reviews.'
    },
    restaurants: {
      title: 'All Restaurants',
      subtitle: 'Review registered restaurants and control their visibility on the GYRO homepage.'
    },
    reservations: {
      title: 'All Reservations',
      subtitle: 'Monitor booking traffic across every restaurant and assist with escalations.'
    },
    users: {
      title: 'Users & Owners',
      subtitle: 'Manage registered restaurant owners and customer accounts across the platform.'
    },
    reviews: {
      title: 'Reviews Moderation',
      subtitle: 'Inspect customer feedback and hide inappropriate or spam reviews.'
    }
  };

  function statusTagClass(status) {
    switch (String(status || '').toLowerCase()) {
      case 'active':
        return 'tag--active';
      case 'full':
        return 'tag--full';
      case 'inactive':
        return 'tag--inactive';
      case 'suspended':
        return 'tag--suspended';
      default:
        return 'tag--inactive';
    }
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('[data-admin-tab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-admin-tab') === tabName);
    });
    document.querySelectorAll('.admin-section').forEach(function (sec) {
      sec.classList.toggle('is-active', sec.id === 'tab-' + tabName);
    });

    const meta = TAB_META[tabName] || TAB_META.overview;
    if (pageTitle) pageTitle.textContent = meta.title;
    if (pageSubtitle) pageSubtitle.textContent = meta.subtitle;

    // Close mobile sidebar drawer if open
    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) backdrop.classList.remove('is-open');

    renderAll();
  }

  function renderOverview(state) {
    const esc = window.GyroAPI.escapeHtml;
    const restaurants = state.restaurants || [];
    const users = state.users || [];
    const reservations = state.reservations || [];

    const activeRests = restaurants.filter(function (r) {
      return r.status === 'active';
    }).length;
    const ownersCount = users.filter(function (u) {
      return u.role === 'owner';
    }).length;
    const findersCount = users.filter(function (u) {
      return u.role === 'finder';
    }).length;
    const confirmedCount = reservations.filter(function (r) {
      return r.status === 'confirmed';
    }).length;
    const pendingCount = reservations.filter(function (r) {
      return r.status === 'pending';
    }).length;

    document.getElementById('kpiTotalRestaurants').textContent = String(restaurants.length);
    document.getElementById('kpiActiveRestaurants').textContent = activeRests + ' active listings';
    document.getElementById('kpiTotalUsers').textContent = String(users.length);
    document.getElementById('kpiUserBreakdown').textContent =
      ownersCount + ' owners · ' + findersCount + ' finders';
    document.getElementById('kpiTotalReservations').textContent = String(reservations.length);
    document.getElementById('kpiConfirmedReservations').textContent = confirmedCount + ' accepted';
    document.getElementById('kpiPendingReservations').textContent = String(pendingCount);

    document.getElementById('navRestCount').textContent = String(restaurants.length);
    const pendingBadge = document.getElementById('navPendingResvCount');
    if (pendingCount > 0) {
      pendingBadge.style.display = 'inline-block';
      pendingBadge.textContent = String(pendingCount);
    } else {
      pendingBadge.style.display = 'none';
    }

    document.getElementById('overviewRestaurantsBody').innerHTML = restaurants.length
      ? restaurants
          .slice(0, 6)
          .map(function (r) {
            const newBadge = r.is_new
              ? ' <span class="tag tag--owner" style="padding:1px 6px;font-size:10px;margin-left:4px;">NEW</span>'
              : '';
            return (
              '<tr>' +
              '  <td><span class="customer-name">' + esc(r.name) + '</span>' + newBadge + '<div style="font-size:12px;color:#6a7282;">' + esc(r.cuisine_type) + '</div></td>' +
              '  <td>' + esc(r.owner_name || '-') + '</td>' +
              '  <td>' + esc(r.available_seats) + '/' + esc(r.total_seats) + '</td>' +
              '  <td><span class="tag ' + statusTagClass(r.status) + '">' + esc(String(r.status || '').toUpperCase()) + '</span></td>' +
              '</tr>'
            );
          })
          .join('')
      : '<tr><td colspan="4" class="empty-state">No restaurants registered yet.</td></tr>';

    document.getElementById('overviewReservationsBody').innerHTML = reservations.length
      ? reservations
          .slice(0, 5)
          .map(function (r) {
            const badge = window.GyroAPI.mapReservationStatusLabel(r.status);
            return (
              '<tr>' +
              '  <td><span class="booking-code">' + esc(r.booking_code) + '</span></td>' +
              '  <td>' + esc(r.restaurant_name || '-') + '</td>' +
              '  <td><span class="customer-name">' + esc(r.customer_name) + '</span></td>' +
              '  <td><span class="tag ' + badge.cls + '">' + esc(badge.label) + '</span></td>' +
              '</tr>'
            );
          })
          .join('')
      : '<tr><td colspan="4" class="empty-state">No reservations yet.</td></tr>';
  }

  function renderRestaurantsTable(state) {
    const esc = window.GyroAPI.escapeHtml;
    let list = state.restaurants || [];

    if (restFilter !== 'all') {
      list = list.filter(function (r) {
        return r.status === restFilter;
      });
    }
    if (restSearch) {
      const q = restSearch.toLowerCase();
      list = list.filter(function (r) {
        return (
          String(r.name || '').toLowerCase().indexOf(q) !== -1 ||
          String(r.owner_name || '').toLowerCase().indexOf(q) !== -1 ||
          String(r.cuisine_type || '').toLowerCase().indexOf(q) !== -1
        );
      });
    }

    const tbody = document.getElementById('adminRestaurantsBody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No restaurants found.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(function (r) {
        const newBadge = r.is_new
          ? ' <span class="tag tag--owner" style="padding:1px 6px;font-size:10px;margin-left:4px;">NEW</span>'
          : '';
        return (
          '<tr>' +
          '  <td><span class="customer-name">' + esc(r.name) + '</span>' + newBadge + '<div style="font-size:12px;color:#6a7282;">' + esc(r.cuisine_type) + '</div></td>' +
          '  <td>' + esc(r.owner_name || '-') + '<div style="font-size:12px;color:#6a7282;">' + esc(r.email || '') + '</div></td>' +
          '  <td>' + esc(r.available_seats) + ' / ' + esc(r.total_seats) + ' seats</td>' +
          '  <td><span class="tag ' + statusTagClass(r.status) + '">' + esc(String(r.status || '').toUpperCase()) + '</span></td>' +
          '  <td>' +
          '    <select class="field-select" style="height:32px;font-size:12px;width:128px;padding:0 28px 0 10px;" data-change-rest-status="' + esc(r.id) + '">' +
          '      <option value="active"' + (r.status === 'active' ? ' selected' : '') + '>ACTIVE</option>' +
          '      <option value="full"' + (r.status === 'full' ? ' selected' : '') + '>FULL</option>' +
          '      <option value="inactive"' + (r.status === 'inactive' ? ' selected' : '') + '>INACTIVE</option>' +
          '    </select>' +
          '  </td>' +
          '  <td>' +
          '    <div class="action-group">' +
          '      <button type="button" class="btn btn-secondary btn-sm" data-inspect-rest="' + esc(r.id) + '">Inspect</button>' +
          '      <button type="button" class="btn btn-ghost-red btn-sm" data-delete-rest="' + esc(r.id) + '">Delete</button>' +
          '    </div>' +
          '  </td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function renderReservationsTable(state) {
    const esc = window.GyroAPI.escapeHtml;
    let list = state.reservations || [];

    if (resvFilter !== 'all') {
      list = list.filter(function (r) {
        return r.status === resvFilter;
      });
    }
    if (resvSearch) {
      const q = resvSearch.toLowerCase();
      list = list.filter(function (r) {
        return (
          String(r.booking_code || '').toLowerCase().indexOf(q) !== -1 ||
          String(r.customer_name || '').toLowerCase().indexOf(q) !== -1 ||
          String(r.restaurant_name || '').toLowerCase().indexOf(q) !== -1
        );
      });
    }

    const tbody = document.getElementById('adminReservationsBody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No reservations found.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(function (r) {
        const badge = window.GyroAPI.mapReservationStatusLabel(r.status);
        const actions =
          r.status === 'pending'
            ? '<div class="action-group">' +
              '  <button type="button" class="btn btn-primary btn-sm" data-admin-resv-action="confirmed" data-id="' + esc(r.id) + '">Accept</button>' +
              '  <button type="button" class="btn btn-secondary btn-sm" data-admin-resv-action="rejected" data-id="' + esc(r.id) + '">Reject</button>' +
              '</div>'
            : '<button type="button" class="btn btn-ghost-red btn-sm" data-inspect-resv="' + esc(r.id) + '">View</button>';

        return (
          '<tr>' +
          '  <td><span class="booking-code">' + esc(r.booking_code) + '</span></td>' +
          '  <td>' + esc(r.restaurant_name || '-') + '</td>' +
          '  <td><span class="customer-name">' + esc(r.customer_name) + '</span></td>' +
          '  <td>' + esc(window.GyroAPI.formatDateShort(r.reservation_date)) + ' · ' + esc(r.start_time) + '</td>' +
          '  <td>' + esc(r.seat_count) + '</td>' +
          '  <td><span class="tag ' + badge.cls + '">' + esc(badge.label) + '</span></td>' +
          '  <td>' + actions + '</td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function renderUsersTable(state) {
    const esc = window.GyroAPI.escapeHtml;
    let list = state.users || [];

    if (userFilter !== 'all') {
      list = list.filter(function (u) {
        return u.role === userFilter;
      });
    }
    if (userSearch) {
      const q = userSearch.toLowerCase();
      list = list.filter(function (u) {
        return (
          String(u.full_name || '').toLowerCase().indexOf(q) !== -1 ||
          String(u.email || '').toLowerCase().indexOf(q) !== -1
        );
      });
    }

    const tbody = document.getElementById('adminUsersBody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No users found.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(function (u) {
        const isSuspended = u.status === 'suspended';
        return (
          '<tr>' +
          '  <td><span class="customer-name">' + esc(u.full_name) + '</span></td>' +
          '  <td>' + esc(u.email) + '</td>' +
          '  <td>' + esc(u.phone || '-') + '</td>' +
          '  <td><span class="tag ' + (u.role === 'owner' ? 'tag--owner' : 'tag--finder') + '">' + esc(String(u.role || '').toUpperCase()) + '</span></td>' +
          '  <td><span class="tag ' + statusTagClass(u.status) + '">' + esc(String(u.status || 'active').toUpperCase()) + '</span></td>' +
          '  <td>' +
          '    <button type="button" class="btn ' + (isSuspended ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-toggle-user="' + esc(u.id) + '">' +
          (isSuspended ? 'Activate' : 'Suspend') +
          '    </button>' +
          '  </td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function renderReviewsTable(state) {
    const esc = window.GyroAPI.escapeHtml;
    const list = state.reviews || [];
    const tbody = document.getElementById('adminReviewsBody');

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No reviews yet.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(function (rev) {
        const isVis = rev.visible !== false;
        return (
          '<tr>' +
          '  <td><span class="customer-name">' + esc(rev.restaurant_name) + '</span></td>' +
          '  <td>' + esc(rev.customer_name) + '</td>' +
          '  <td style="color:#a65f00;font-weight:700;white-space:nowrap;">★ ' + esc(rev.rating) + '/5</td>' +
          '  <td style="max-width:300px;">' + esc(rev.comment) + '</td>' +
          '  <td><span class="tag ' + (isVis ? 'tag--active' : 'tag--inactive') + '">' + (isVis ? 'Visible' : 'Hidden') + '</span></td>' +
          '  <td>' +
          '    <button type="button" class="btn btn-secondary btn-sm" data-toggle-review="' + esc(rev.id) + '">' +
          (isVis ? 'Hide' : 'Restore') +
          '    </button>' +
          '  </td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function openInspectModal(title, html) {
    inspectTitle.textContent = title;
    inspectBody.innerHTML = html;
    inspectModal.classList.add('is-open');
  }

  function renderAll() {
    const state = window.GyroAPI.loadState();
    renderOverview(state);
    renderRestaurantsTable(state);
    renderReservationsTable(state);
    renderUsersTable(state);
    renderReviewsTable(state);
  }

  // Navigation events
  document.querySelectorAll('[data-admin-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-admin-tab'));
    });
  });

  document.querySelectorAll('[data-jump-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-jump-tab'));
    });
  });

  // Filters & Search
  document.querySelectorAll('[data-rest-filter]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('[data-rest-filter]').forEach(function (t) {
        t.classList.remove('is-active');
      });
      tab.classList.add('is-active');
      restFilter = tab.getAttribute('data-rest-filter');
      renderAll();
    });
  });
  document.getElementById('adminRestSearch').addEventListener('input', function (e) {
    restSearch = e.target.value || '';
    renderAll();
  });

  document.querySelectorAll('[data-resv-filter]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('[data-resv-filter]').forEach(function (t) {
        t.classList.remove('is-active');
      });
      tab.classList.add('is-active');
      resvFilter = tab.getAttribute('data-resv-filter');
      renderAll();
    });
  });
  document.getElementById('adminResvSearch').addEventListener('input', function (e) {
    resvSearch = e.target.value || '';
    renderAll();
  });

  document.querySelectorAll('[data-user-filter]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('[data-user-filter]').forEach(function (t) {
        t.classList.remove('is-active');
      });
      tab.classList.add('is-active');
      userFilter = tab.getAttribute('data-user-filter');
      renderAll();
    });
  });
  document.getElementById('adminUserSearch').addEventListener('input', function (e) {
    userSearch = e.target.value || '';
    renderAll();
  });

  // Delegated actions: Restaurants
  document.getElementById('adminRestaurantsBody').addEventListener('change', function (e) {
    const sel = e.target.closest('[data-change-rest-status]');
    if (!sel) return;
    const id = Number(sel.getAttribute('data-change-rest-status'));
    const newStatus = sel.value;
    const state = window.GyroAPI.loadState();
    const rest = state.restaurants.find(function (r) {
      return Number(r.id) === id;
    });
    if (rest) {
      rest.status = newStatus;
      if (newStatus === 'full') rest.available_seats = 0;
      window.GyroAPI.saveState(state);
      renderAll();
      window.GyroAPI.showToast(
        'Status of "' + rest.name + '" updated to ' + newStatus.toUpperCase() + '.',
        'success'
      );
    }
  });

  document.getElementById('adminRestaurantsBody').addEventListener('click', function (e) {
    const deleteBtn = e.target.closest('[data-delete-rest]');
    if (deleteBtn) {
      const delId = Number(deleteBtn.getAttribute('data-delete-rest'));
      const state = window.GyroAPI.loadState();
      const target = (state.restaurants || []).find(function (item) {
        return Number(item.id) === delId;
      });
      if (!target || !adminDeleteModal) return;
      pendingDeleteRestId = delId;
      adminDeleteText.innerHTML =
        'Are you sure you want to permanently delete <strong>' +
        window.GyroAPI.escapeHtml(target.name) +
        '</strong>? All menus, reservations, and reviews for this restaurant will also be removed.';
      adminDeleteModal.classList.add('is-open');
      return;
    }

    const btn = e.target.closest('[data-inspect-rest]');
    if (!btn) return;
    const id = Number(btn.getAttribute('data-inspect-rest'));
    const state = window.GyroAPI.loadState();
    const r = state.restaurants.find(function (item) {
      return Number(item.id) === id;
    });
    if (!r) return;
    const esc = window.GyroAPI.escapeHtml;
    openInspectModal(
      'Restaurant Profile — ' + r.name,
      '<div class="detail-kv-grid">' +
        '<div><div class="detail-kv-label">Restaurant Name</div><div class="detail-kv-value">' + esc(r.name) + '</div></div>' +
        '<div><div class="detail-kv-label">Cuisine Type</div><div class="detail-kv-value">' + esc(r.cuisine_type) + '</div></div>' +
        '<div><div class="detail-kv-label">Owner</div><div class="detail-kv-value">' + esc(r.owner_name || '-') + '</div></div>' +
        '<div><div class="detail-kv-label">Status</div><div class="detail-kv-value"><span class="tag ' + statusTagClass(r.status) + '">' + esc(String(r.status).toUpperCase()) + '</span></div></div>' +
        '<div><div class="detail-kv-label">Contact</div><div class="detail-kv-value">' + esc(r.phone) + ' · ' + esc(r.email) + '</div></div>' +
        '<div><div class="detail-kv-label">Capacity</div><div class="detail-kv-value">' + esc(r.available_seats) + ' available / ' + esc(r.total_seats) + ' total</div></div>' +
      '</div>' +
      '<div style="border-top:0.8px solid #e5e7eb;padding-top:12px;">' +
        '<div class="detail-kv-label">Address</div>' +
        '<div class="detail-kv-value" style="font-weight:400;">' + esc(r.address) + '</div>' +
      '</div>' +
      '<div>' +
        '<div class="detail-kv-label">Reservation Rules</div>' +
        '<pre style="margin:4px 0 0;font-family:Consolas,monospace;font-size:12.5px;white-space:pre-wrap;color:#4a5565;background:#f9fafb;padding:10px;border:0.8px solid #e5e7eb;">' + esc(r.rules || '-') + '</pre>' +
      '</div>'
    );
  });

  // Delegated actions: Reservations
  document.getElementById('adminReservationsBody').addEventListener('click', async function (e) {
    const actionBtn = e.target.closest('[data-admin-resv-action]');
    const viewBtn = e.target.closest('[data-inspect-resv]');

    if (actionBtn) {
      const id = actionBtn.getAttribute('data-id');
      const status = actionBtn.getAttribute('data-admin-resv-action');
      const note =
        status === 'confirmed'
          ? 'Approved via Admin Control Center.'
          : 'Rejected via Admin Control Center.';
      await window.GyroAPI.updateReservationStatus(id, status, note);
      renderAll();
      window.GyroAPI.showToast(
        'Reservation updated to ' + (status === 'confirmed' ? 'ACCEPTED' : 'REJECTED') + '.',
        'success'
      );
      return;
    }

    if (viewBtn) {
      const id = viewBtn.getAttribute('data-inspect-resv');
      const state = window.GyroAPI.loadState();
      const r = state.reservations.find(function (item) {
        return item.id === id;
      });
      if (!r) return;
      const esc = window.GyroAPI.escapeHtml;
      const badge = window.GyroAPI.mapReservationStatusLabel(r.status);
      openInspectModal(
        'Reservation ' + r.booking_code,
        '<div class="detail-kv-grid">' +
          '<div><div class="detail-kv-label">Restaurant</div><div class="detail-kv-value">' + esc(r.restaurant_name) + '</div></div>' +
          '<div><div class="detail-kv-label">Status</div><div class="detail-kv-value"><span class="tag ' + badge.cls + '">' + esc(badge.label) + '</span></div></div>' +
          '<div><div class="detail-kv-label">Customer</div><div class="detail-kv-value">' + esc(r.customer_name) + '</div></div>' +
          '<div><div class="detail-kv-label">Schedule</div><div class="detail-kv-value">' + esc(window.GyroAPI.formatDateShort(r.reservation_date)) + ' · ' + esc(r.start_time) + ' (' + esc(r.seat_count) + ' seats)</div></div>' +
        '</div>' +
        '<div style="border-top:0.8px solid #e5e7eb;padding-top:12px;">' +
          '<div class="detail-kv-label">Customer Notes</div>' +
          '<div class="detail-kv-value" style="font-weight:400;">' + esc(r.notes || '-') + '</div>' +
        '</div>' +
        '<div>' +
          '<div class="detail-kv-label">Owner / Admin Notes</div>' +
          '<div class="detail-kv-value" style="font-weight:400;">' + esc(r.owner_response_notes || '-') + '</div>' +
        '</div>'
      );
    }
  });

  // Delegated actions: Users
  document.getElementById('adminUsersBody').addEventListener('click', function (e) {
    const btn = e.target.closest('[data-toggle-user]');
    if (!btn) return;
    const id = btn.getAttribute('data-toggle-user');
    const state = window.GyroAPI.loadState();
    const user = state.users.find(function (u) {
      return u.id === id;
    });
    if (!user) return;
    user.status = user.status === 'suspended' ? 'active' : 'suspended';
    window.GyroAPI.saveState(state);
    renderAll();
    window.GyroAPI.showToast(
      'Account "' + user.full_name + '" status changed to ' + user.status.toUpperCase() + '.',
      'success'
    );
  });

  // Delegated actions: Reviews
  document.getElementById('adminReviewsBody').addEventListener('click', function (e) {
    const btn = e.target.closest('[data-toggle-review]');
    if (!btn) return;
    const id = btn.getAttribute('data-toggle-review');
    const state = window.GyroAPI.loadState();
    const rev = state.reviews.find(function (r) {
      return r.id === id;
    });
    if (!rev) return;
    rev.visible = rev.visible === false;
    window.GyroAPI.saveState(state);
    renderAll();
    window.GyroAPI.showToast(
      rev.visible ? 'Review restored to public view.' : 'Review hidden from public view.',
      'success'
    );
  });

  if (adminDeleteModal) {
    adminDeleteModal.addEventListener('click', function (e) {
      if (e.target === adminDeleteModal || e.target.hasAttribute('data-close-admin-delete')) {
        adminDeleteModal.classList.remove('is-open');
        pendingDeleteRestId = null;
      }
    });
  }

  if (btnConfirmAdminDelete) {
    btnConfirmAdminDelete.addEventListener('click', function () {
      if (pendingDeleteRestId === null) return;
      const deleted = window.GyroAPI.deleteRestaurant(pendingDeleteRestId);
      pendingDeleteRestId = null;
      if (adminDeleteModal) adminDeleteModal.classList.remove('is-open');
      renderAll();
      if (deleted) {
        window.GyroAPI.showToast('Restaurant "' + deleted.name + '" deleted permanently.', 'success');
      }
    });
  }

  if (inspectModal) {
    inspectModal.addEventListener('click', function (e) {
      if (e.target === inspectModal || e.target.hasAttribute('data-close-inspect')) {
        inspectModal.classList.remove('is-open');
      }
    });
  }

  window.GyroAPI.initSidebarShell();
  renderAll();
})();
