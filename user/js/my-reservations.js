document.addEventListener('DOMContentLoaded', async function () {
  const list = document.getElementById('reservationList');
  const message = document.getElementById('reservationMessage');
  const refreshButton = document.getElementById('refreshReservations');
  const tabs = Array.from(document.querySelectorAll('.reservation-tab'));
  let reservations = [];
  let restaurantNames = {};
  let activeFilter = 'all';

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  function formatDate(value) {
    if (!value) return 'Date not available';
    const date = new Date(value + (String(value).length === 10 ? 'T00:00:00' : ''));
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  }

  function statusOf(item) { return String(item.status || 'pending').toLowerCase(); }
  function isPast(item) {
    if (!item.reservation_date) return false;
    const end = new Date(item.reservation_date + 'T' + (item.start_time || '00:00').slice(0, 8));
    end.setMinutes(end.getMinutes() + Number(item.duration_minutes || 0));
    return end.getTime() < Date.now();
  }

  function matchesFilter(item) {
    const status = statusOf(item);
    if (activeFilter === 'cancelled') return status === 'cancelled' || status === 'rejected';
    if (activeFilter === 'past') return isPast(item) && status !== 'cancelled' && status !== 'rejected';
    if (activeFilter === 'upcoming') return !isPast(item) && status !== 'cancelled' && status !== 'rejected';
    return true;
  }

  function render() {
    const filtered = reservations.filter(matchesFilter);
    list.innerHTML = filtered.map(item => {
      const status = statusOf(item);
      const restaurant = restaurantNames[String(item.restaurant_id)] || ('Restaurant #' + (item.restaurant_id ?? '-'));
      const time = item.start_time ? String(item.start_time).slice(0, 5) : 'Time not available';
      const duration = item.duration_minutes ? `${item.duration_minutes} minutes` : 'Not specified';
      const code = item.booking_code || item.reservation_code || item.confirmation_code || item.id || 'N/A';
      const canCancel = status === 'pending';
      return `<article class="reservation-card">
        <div>
          <h2>${escapeHTML(restaurant)}</h2>
          <p class="reservation-code">Booking code: ${escapeHTML(code)}</p>
          <div class="reservation-details">
            <span>▦ ${escapeHTML(formatDate(item.reservation_date))}</span>
            <span>◷ ${escapeHTML(time)}</span>
            <span>♧ ${escapeHTML(item.seat_count ?? '-')} seats</span>
            <span>◴ ${escapeHTML(duration)}</span>
          </div>
          <span class="reservation-status ${escapeHTML(status)}">${escapeHTML(status)}</span>
        </div>
        <div class="reservation-actions">
          ${canCancel ? `<button class="cancel-reservation" type="button" data-cancel-id="${escapeHTML(item.id)}">Cancel reservation</button>` : ''}
        </div>
      </article>`;
    }).join('');
    message.hidden = filtered.length > 0;
    message.classList.remove('error');
    message.textContent = reservations.length === 0 ? 'You have no reservations yet.' : 'No reservations in this category.';
  }

  async function loadReservations() {
    message.hidden = false;
    message.classList.remove('error');
    message.textContent = 'Loading your reservations...';
    list.innerHTML = '';

    const session = await LayapAPI.session();
    if (!session.ok || !session.data || session.data.role !== 'finder') {
      window.location.href = 'login.html';
      return;
    }

    const [reservationResult, restaurantResult] = await Promise.all([
      LayapAPI.reservations(), LayapAPI.restaurants()
    ]);

    if (!reservationResult.ok) {
      message.textContent = reservationResult.message || 'Could not load reservations. Please try again.';
      message.classList.add('error');
      return;
    }

    reservations = Array.isArray(reservationResult.data) ? reservationResult.data : [];
    restaurantNames = {};
    if (restaurantResult.ok && Array.isArray(restaurantResult.data)) {
      restaurantResult.data.forEach(restaurant => {
        restaurantNames[String(restaurant.id)] = restaurant.name;
      });
    }
    render();
  }

  tabs.forEach(tab => tab.addEventListener('click', function () {
    activeFilter = tab.dataset.filter;
    tabs.forEach(item => item.classList.toggle('active', item === tab));
    render();
  }));

  refreshButton.addEventListener('click', loadReservations);

  list.addEventListener('click', async function (event) {
    const button = event.target.closest('[data-cancel-id]');
    if (!button) return;
    const id = button.dataset.cancelId;
    if (!id || !confirm('Are you sure you want to cancel this reservation?')) return;

    button.disabled = true;
    button.textContent = 'Cancelling...';
    const result = await LayapAPI.cancelReservation(id);
    if (!result.ok) {
      alert(result.message || 'Failed to cancel reservation.');
      button.disabled = false;
      button.textContent = 'Cancel reservation';
      return;
    }
    await loadReservations();
  });

  await loadReservations();
});
