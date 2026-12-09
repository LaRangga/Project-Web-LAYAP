

document.addEventListener("DOMContentLoaded", function () {

    const booking = JSON.parse(
        localStorage.getItem("layapBooking") || "null"
    );

    if (!booking) {
        alert("Data reservasi tidak ditemukan!");
        window.location.href = "home.html";
        return;
    }

    // Menampilkan nama restoran
    document.getElementById("successRestaurant").textContent =
        booking.restaurant || "-";

    // Menampilkan detail reservasi
    document.getElementById("successDate").textContent =
        booking.date || "-";

    document.getElementById("successTime").textContent =
        booking.time || "-";

    document.getElementById("successSeats").textContent =
        booking.seats || "-";

    document.getElementById("successDuration").textContent =
        booking.duration
            ? booking.duration + " Hour"
            : "-";

});
