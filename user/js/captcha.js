document.addEventListener('DOMContentLoaded', function () {
  const booking = JSON.parse(localStorage.getItem('layapBooking') || 'null');
  const button = document.getElementById('confirmBooking');
  const checkbox = document.getElementById('robotCheckbox');
  if (booking) {
    document.getElementById('captchaRestaurant').textContent = booking.restaurant || '-';
    document.getElementById('captchaDate').textContent = booking.date || '-';
    document.getElementById('captchaTime').textContent = booking.time || '-';
    document.getElementById('captchaSeats').textContent = booking.seats || '-';
  }
  button.addEventListener('click', async function () {
    if (!checkbox.checked) { alert("Silakan centang I'm not a robot terlebih dahulu!"); return; }
    if (!booking || !booking.restaurant_id) { alert('Data restoran tidak valid. Pilih restoran kembali.'); window.location.href = 'home.html'; return; }
    button.disabled = true;
    try {
      const payload = {
        restaurant_id: String(booking.restaurant_id),
        seat_count: String(booking.seats),
        reservation_date: booking.date,
        start_time: booking.time,
        duration_minutes: String(Number(booking.duration || 1) * 60),
        notes: booking.notes || null
      };
      const result = await LayapAPI.createReservation(payload);
      if (!result.ok) { alert(result.message || 'Reservasi gagal disimpan.'); return; }
      const saved = Array.isArray(result.data) ? result.data[0] : result.data;
      booking.reservation_id = saved && saved.id;
      localStorage.setItem('layapBooking', JSON.stringify(booking));
      window.location.href = 'success.html';
    } finally { button.disabled = false; }
  });
});
