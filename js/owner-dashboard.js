
/**
 * GYRO — Owner Dashboard Controller
 * Overview KPIs, Reservations Table, Accept/Reject Flow
 * Accept = approved
 * Reject = rejected
 */

(function () {
  'use strict';

  let currentView = window.location.hash === '#reservations'
    ? 'reservations'
    : 'overview';

  let currentStatusFilter = 'all';
  let currentSearchQuery = '';
  let pendingDecision = null;

  const navOverview = document.getElementById('navOverview');
  const navReservations = document.getElementById('navReservations');
  const pendingCountBadge = document.getElementById('pendingCountBadge');
  const overviewStatsSection = document.getElementById('overviewStatsSection');
  const tableTitle = document.getElementById('reservationsTableTitle');
  const btnToggleAll = document.getElementById('btnToggleAllReservations');
  const toolbar = document.getElementById('reservationsToolbar');
  const searchInput = document.getElementById('reservationSearchInput');
  const tableBody = document.getElementById('reservationsTableBody');

  const statTodayCount = document.getElementById('statTodayCount');
  const statTodayCaption = document.getElementById('statTodayCaption');
  const statSeatsReserved = document.getElementById('statSeatsReserved');
  const statAvailableSeats = document.getElementById('statAvailableSeats');
  const statTotalSeatsCaption = document.getElementById('statTotalSeatsCaption');
  const ownerGreeting = document.getElementById('ownerGreeting');
  const ownerDate = document.getElementById('ownerDate');
  const restSwitcher = document.getElementById('dashboardRestaurantSwitcher');

  const decisionModal = document.getElementById('decisionModal');
  const decisionModalTitle = document.getElementById('decisionModalTitle');
  const decisionSummary = document.getElementById('decisionSummary');
  const ownerNotesLabel = document.getElementById('ownerNotesLabel');
  const ownerNotesInput = document.getElementById('ownerResponseNotes');
  const btnConfirmDecision = document.getElementById('btnConfirmDecision');
  const decisionForm = document.getElementById('decisionForm');

  const detailModal = document.getElementById('detailModal');
  const detailModalBody = document.getElementById('detailModalBody');

  function getActiveRestaurant(state) {
    const restaurants = state.restaurants || [];

    return restaurants.find(function (r) {
      return Number(r.id) === Number(state.activeRestaurantId);
    }) || restaurants[0];
  }

  function getOwnerReservations(state) {
    const activeRest = getActiveRestaurant(state);

    if (!activeRest) return state.reservations || [];

    return (state.reservations || []).filter(function (r) {
      return Number(r.restaurant_id) === Number(activeRest.id);
    });
  }

  function renderHeader(state) {
    if (ownerGreeting) {
      const name = (state.session && state.session.full_name) || 'Restaurant Owner';
      ownerGreeting.textContent = 'Good morning, ' + name;
    }

    if (ownerDate) {
      ownerDate.textContent = window.GyroAPI.formatTodayLong();
    }

    if (restSwitcher) {
      const restaurants = state.restaurants || [];

      if (!restaurants.length) {
        restSwitcher.style.display = 'none';
      } else {
        const active = getActiveRestaurant(state);
        const esc = window.GyroAPI.escapeHtml;

        restSwitcher.style.display = '';
        restSwitcher.innerHTML = restaurants.map(function (r) {
          return '<option value="' + esc(r.id) + '"' +
            (active && Number(r.id) === Number(active.id) ? ' selected' : '') +
            '>' + esc(r.name) + '</option>';
        }).join('');
      }
    }
  }

  function renderStats(state) {
    const rest = getActiveRestaurant(state);
    const list = getOwnerReservations(state);

    const pendingCount = list.filter(function (r) {
      return r.status === 'pending';
    }).length;

    const approvedCount = list.filter(function (r) {
      return r.status === 'approved';
    }).length;

    if (pendingCountBadge) {
      pendingCountBadge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
      pendingCountBadge.textContent = String(pendingCount);
    }

    const activeBookings = list.filter(function (r) {
      return r.status === 'approved' || r.status === 'pending';
    });

    const totalSeats = rest ? Number(rest.total_seats) || 0 : 0;

    const reservedSeats = activeBookings.reduce(function (sum, r) {
      return sum + (Number(r.seat_count) || 0);
    }, 0);

    const availableSeats = rest
      ? Math.max(0, (Number(rest.available_seats) || totalSeats) - reservedSeats)
      : 0;

    if (statTodayCount) statTodayCount.textContent = String(list.length);

    if (statTodayCaption) {
      statTodayCaption.textContent = list.length
        ? pendingCount + ' pending · ' + approvedCount + ' accepted'
        : 'No reservations yet';
    }

    if (statSeatsReserved) statSeatsReserved.textContent = String(reservedSeats);
    if (statAvailableSeats) statAvailableSeats.textContent = String(availableSeats);

    if (statTotalSeatsCaption) {
      statTotalSeatsCaption.textContent = rest
        ? 'of ' + totalSeats + ' total seats (' + rest.name + ')'
        : 'No restaurant added yet';
    }
  }

  function renderViewChrome() {
    const isAll = currentView === 'reservations';

    if (navOverview) navOverview.classList.toggle('is-active', !isAll);
    if (navReservations) navReservations.classList.toggle('is-active', isAll);

    if (overviewStatsSection) overviewStatsSection.style.display = isAll ? 'none' : '';
    if (toolbar) toolbar.style.display = isAll ? 'flex' : '';

    if (tableTitle) {
      tableTitle.textContent = isAll ? 'All Reservations' : 'Recent Reservations';
    }

    if (btnToggleAll) {
      btnToggleAll.textContent = isAll ? 'Back to Overview' : 'View all';
    }
  }

  function renderTable(state) {
    const esc = window.GyroAPI.escapeHtml;
    let list = getOwnerReservations(state);

    if (currentView === 'reservations') {
      if (currentStatusFilter !== 'all') {
        list = list.filter(function (r) {
          return r.status === currentStatusFilter;
        });
      }

      if (currentSearchQuery) {
        const q = currentSearchQuery.toLowerCase();

        list = list.filter(function (r) {
          return (
            String(r.booking_code || '').toLowerCase().includes(q) ||
            String(r.customer_name || '').toLowerCase().includes(q) ||
            String(r.notes || '').toLowerCase().includes(q)
          );
        });
      }
    }

    if (!list.length) {
      const rest = getActiveRestaurant(state);

      const hint = rest
        ? 'No reservations yet for <strong>' + esc(rest.name) + '</strong>.'
        : 'No reservations yet. <a href="owner-create-restaurant.html" style="color:#e1150e;font-weight:600;text-decoration:underline;">Add your first restaurant</a> to get started.';

      tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">' + hint + '</td></tr>';
      return;
    }

    tableBody.innerHTML = list.map(function (r) {
      const badge = window.GyroAPI.mapReservationStatusLabel(r.status);
      const isPending = r.status === 'pending';

      const actionHtml = isPending
        ? '<div class="action-group">' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="accept" data-id="' + esc(r.id) + '">Accept</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="reject" data-id="' + esc(r.id) + '">Reject</button>' +
          '</div>'
        : '<div class="action-group">' +
          '<button type="button" class="btn btn-ghost-red btn-sm" data-action="view" data-id="' + esc(r.id) + '">View</button>' +
          '</div>';

      return '<tr>' +
        '<td><span class="booking-code">' + esc(r.booking_code) + '</span></td>' +
        '<td><span class="customer-name">' + esc(r.customer_name) + '</span></td>' +
        '<td>' + esc(window.GyroAPI.formatDateShort(r.reservation_date)) + '</td>' +
        '<td>' + esc(r.start_time) + '</td>' +
        '<td>' + esc(r.seat_count) + '</td>' +
        '<td><span class="tag ' + badge.cls + '">' + esc(badge.label) + '</span></td>' +
        '<td>' + actionHtml + '</td>' +
        '</tr>';
    }).join('');
  }

  function renderAll() {
    const state = window.GyroAPI.loadState();
    renderHeader(state);
    renderViewChrome();
    renderStats(state);
    renderTable(state);
  }

  function openDecisionModal(reservationId, targetStatus) {
    if (!['approved', 'rejected'].includes(targetStatus)) {
      console.error('Invalid reservation status:', targetStatus);
      return;
    }

    const state = window.GyroAPI.loadState();

    const resv = (state.reservations || []).find(function (r) {
      return String(r.id) === String(reservationId);
    });

    if (!resv) return;

    pendingDecision = {
      reservationId: reservationId,
      status: targetStatus
    };

    const isAccept = targetStatus === 'approved';
    const esc = window.GyroAPI.escapeHtml;

    decisionModalTitle.textContent = isAccept
      ? 'Accept Reservation (' + resv.booking_code + ')'
      : 'Reject Reservation (' + resv.booking_code + ')';

    decisionSummary.innerHTML =
      '<strong>' + esc(resv.customer_name) + '</strong> &middot; ' +
      esc(window.GyroAPI.formatDateShort(resv.reservation_date)) +
      ' at ' + esc(resv.start_time) +
      ' &middot; ' + esc(resv.seat_count) + ' seats' +
      (resv.notes
        ? '<div style="margin-top:6px;color:#6a7282;">Customer note: "' + esc(resv.notes) + '"</div>'
        : '');

    ownerNotesLabel.textContent = isAccept
      ? 'Owner Response Notes (Optional)'
      : 'Rejection Reason / Owner Notes (Required)';

    ownerNotesInput.value = '';
    ownerNotesInput.required = !isAccept;
    ownerNotesInput.placeholder = isAccept
      ? 'e.g. Your table has been confirmed, please arrive 10 minutes early.'
      : 'e.g. Sorry, we are fully booked for that time slot.';

    btnConfirmDecision.textContent = isAccept ? 'Confirm Accept' : 'Confirm Reject';

    decisionModal.classList.add('is-open');
    ownerNotesInput.focus();
  }

  function openDetailModal(reservationId) {
    const state = window.GyroAPI.loadState();

    const r = (state.reservations || []).find(function (item) {
      return String(item.id) === String(reservationId);
    });

    if (!r) return;

    const esc = window.GyroAPI.escapeHtml;
    const badge = window.GyroAPI.mapReservationStatusLabel(r.status);

    detailModalBody.innerHTML =
      '<div class="detail-kv-grid">' +
      '<div><div class="detail-kv-label">Booking Code</div><div class="detail-kv-value"><span class="booking-code">' + esc(r.booking_code) + '</span></div></div>' +
      '<div><div class="detail-kv-label">Status</div><div class="detail-kv-value"><span class="tag ' + badge.cls + '">' + esc(badge.label) + '</span></div></div>' +
      '<div><div class="detail-kv-label">Customer</div><div class="detail-kv-value">' + esc(r.customer_name) + '</div></div>' +
      '<div><div class="detail-kv-label">Email</div><div class="detail-kv-value">' + esc(r.customer_email || '-') + '</div></div>' +
      '<div><div class="detail-kv-label">Date &amp; Time</div><div class="detail-kv-value">' +
      esc(window.GyroAPI.formatDateShort(r.reservation_date)) + ' · ' + esc(r.start_time) + '</div></div>' +
      '<div><div class="detail-kv-label">Seats &amp; Duration</div><div class="detail-kv-value">' +
      esc(r.seat_count) + ' seats · ' + esc(r.duration_minutes || 90) + ' min</div></div>' +
      '</div>' +
      '<div style="border-top:0.8px solid #e5e7eb;padding-top:14px;">' +
      '<div class="detail-kv-label">Customer Notes</div>' +
      '<div class="detail-kv-value" style="font-weight:400;color:#4a5565;">' + esc(r.notes || 'No special notes.') + '</div>' +
      '</div>' +
      '<div><div class="detail-kv-label">Owner Response Notes</div>' +
      '<div class="detail-kv-value" style="font-weight:400;color:#4a5565;">' +
      esc(r.owner_response_notes || 'No response notes recorded.') + '</div></div>';

    detailModal.classList.add('is-open');
  }

  if (restSwitcher) {
    restSwitcher.addEventListener('change', function () {
      const state = window.GyroAPI.loadState();
      state.activeRestaurantId = Number(restSwitcher.value);
      window.GyroAPI.saveState(state);
      renderAll();
    });
  }

  if (navOverview) {
    navOverview.addEventListener('click', function () {
      currentView = 'overview';
      window.history.replaceState(null, '', 'owner-dashboard.html');
      renderAll();
    });
  }

  if (navReservations) {
    navReservations.addEventListener('click', function () {
      currentView = 'reservations';
      window.history.replaceState(null, '', 'owner-dashboard.html#reservations');
      renderAll();
    });
  }

  if (btnToggleAll) {
    btnToggleAll.addEventListener('click', function () {
      currentView = currentView === 'overview' ? 'reservations' : 'overview';
      renderAll();
    });
  }

  document.querySelectorAll('[data-status-filter]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('[data-status-filter]').forEach(function (t) {
        t.classList.remove('is-active');
      });

      tab.classList.add('is-active');
      currentStatusFilter = tab.getAttribute('data-status-filter') || 'all';
      renderAll();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      currentSearchQuery = searchInput.value || '';
      renderAll();
    });
  }

  if (tableBody) {
    tableBody.addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;

      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');

      if (action === 'accept') {
        openDecisionModal(id, 'approved');
      } else if (action === 'reject') {
        openDecisionModal(id, 'rejected');
      } else if (action === 'view') {
        openDetailModal(id);
      }
    });
  }

  if (decisionForm) {
    decisionForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (!pendingDecision) return;

      const status = pendingDecision.status;

      if (!['approved', 'rejected'].includes(status)) {
        window.GyroAPI.showToast('Invalid reservation status.', 'warning');
        return;
      }

      const notes = (ownerNotesInput.value || '').trim();

      if (status === 'rejected' && !notes) {
        window.GyroAPI.showToast(
          'Please provide a rejection reason before continuing.',
          'warning'
        );
        ownerNotesInput.focus();
        return;
      }

      btnConfirmDecision.disabled = true;

      try {
        console.log('Sending reservation status:', status);

        const res = await window.GyroAPI.updateReservationStatus(
          pendingDecision.reservationId,
          status,
          notes
        );

        if (res && res.ok) {
          decisionModal.classList.remove('is-open');
          pendingDecision = null;

          const refreshed = await window.GyroAPI.fetchReservations();

          if (refreshed && refreshed.source === 'live') {
            const state = window.GyroAPI.loadState();
            state.reservations = refreshed.items;
            window.GyroAPI.saveState(state);
          }

          renderAll();

          window.GyroAPI.showToast(
            res.message || 'Reservation status updated.',
            'success'
          );
        } else {
          window.GyroAPI.showToast(
            (res && res.message) || 'Failed to update reservation status.',
            'warning'
          );
        }
      } catch (error) {
        console.error('Reservation update error:', error);

        window.GyroAPI.showToast(
          'An error occurred while updating the reservation.',
          'warning'
        );
      } finally {
        btnConfirmDecision.disabled = false;
      }
    });
  }

  if (decisionModal) {
    decisionModal.addEventListener('click', function (e) {
      if (
        e.target === decisionModal ||
        e.target.hasAttribute('data-close-decision')
      ) {
        decisionModal.classList.remove('is-open');
        pendingDecision = null;
      }
    });
  }

  if (detailModal) {
    detailModal.addEventListener('click', function (e) {
      if (
        e.target === detailModal ||
        e.target.hasAttribute('data-close-detail')
      ) {
        detailModal.classList.remove('is-open');
      }
    });
  }

  window.GyroAPI.initSidebarShell({
    onSessionChecked: async function (liveInfo) {
      if (
        !liveInfo.ok ||
        !liveInfo.data ||
        liveInfo.data.role !== 'owner'
      ) {
        window.location.href = 'owner-login.html';
        return;
      }

      const results = await Promise.all([
        window.GyroAPI.fetchRestaurants(),
        window.GyroAPI.fetchReservations()
      ]);

      const state = window.GyroAPI.loadState();

      if (results[0].source === 'live') {
        state.restaurants = results[0].items;

        if (!state.activeRestaurantId && state.restaurants.length) {
          state.activeRestaurantId = state.restaurants[0].id;
        }
      }

      if (results[1].source === 'live') {
        state.reservations = results[1].items;
      }

      window.GyroAPI.saveState(state);
      renderAll();
    }
  });

  renderAll();

})();
