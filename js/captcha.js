document.addEventListener("DOMContentLoaded", function () {

    const booking = JSON.parse(
        localStorage.getItem("layapBooking") || "null"
    );

    const confirmButton = document.getElementById("confirmBooking");
    const checkbox = document.getElementById("robotCheckbox");

    if (booking) {

        // Menampilkan nama restoran
        document.getElementById("captchaRestaurant").textContent =
            booking.restaurant || "-";

        // Menampilkan detail reservasi
        document.getElementById("captchaDate").textContent =
            booking.date || "-";

        document.getElementById("captchaTime").textContent =
            booking.time || "-";

        document.getElementById("captchaSeats").textContent =
            booking.seats || "-";
    }

    confirmButton.addEventListener("click", function () {

        if (!checkbox.checked) {
            alert("Silakan centang I'm not a robot terlebih dahulu!");
            return;
        }

        if (!booking) {
            alert("Data reservasi tidak ditemukan!");
            window.location.href = "reservasi.html";
            return;
        }

        window.location.href = "success.html";
    });

});
