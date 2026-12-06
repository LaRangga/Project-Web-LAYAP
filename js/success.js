
const booking = JSON.parse(
    localStorage.getItem("layapBooking") || "null"
);

if (booking) {
    document.getElementById("successDate").textContent = booking.date;
    document.getElementById("successTime").textContent = booking.time;
    document.getElementById("successSeats").textContent = booking.seats;
    document.getElementById("successDuration").textContent =
        booking.duration + " Hour";
}
