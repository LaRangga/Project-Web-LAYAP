(function (window) {
  const API_BASE = '../api/';
  async function request(file, options = {}) {
    const opts = { method: 'GET', credentials: 'include', headers: { Accept: 'application/json' }, ...options };
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers = { ...opts.headers, 'Content-Type': 'application/json' };
      opts.body = JSON.stringify(opts.body);
    }
    try {
      const response = await fetch(API_BASE + file, opts);
      const json = await response.json();
      return { ok: response.ok && !!json.success, status: response.status, data: json.data, message: json.message || '' };
    } catch (error) {
      return { ok: false, status: 0, data: null, message: 'Tidak dapat terhubung ke backend. Pastikan website dibuka melalui XAMPP.' };
    }
  }
  window.LayapAPI = {
    request,
    login: (email, password) => request('login.php', { method: 'POST', body: { email, password } }),
    register: (payload) => request('register.php', { method: 'POST', body: payload }),
    session: () => request('session_check.php'),
    restaurants: () => request('restaurants.php'),
    reservations: () => request('reservations.php'),
    cancelReservation: (id) => request('cancel_reservation.php', { method: 'PATCH', body: { id } }),
    profile: () => request('profile.php'),
    updateProfile: (payload) => request('profile.php', { method: 'PATCH', body: payload }),
    createReservation: (payload) => request('create_reservation.php', { method: 'POST', body: payload }),
    createReview: (payload) => request('create_review.php', { method: 'POST', body: payload }),
    logout: () => request('logout.php', { method: 'POST' })
  };
})(window);
