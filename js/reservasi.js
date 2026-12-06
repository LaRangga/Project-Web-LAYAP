
document.addEventListener("DOMContentLoaded", function () {

    const bookingForm = document.getElementById("bookingForm");

    const dateInput = document.getElementById("bookingDate");
    const timeInput = document.getElementById("bookingTime");
    const seatsInput = document.getElementById("seats");
    const durationInput = document.getElementById("duration");

    if (!bookingForm) {
        console.error("Form booking tidak ditemukan!");
        return;
    }

    // Ringkasan tanggal
    dateInput.addEventListener("change", function () {
        document.getElementById("summaryDate").textContent =
            dateInput.value || "Not selected";
    });

    // Ringkasan waktu
    timeInput.addEventListener("change", function () {
        document.getElementById("summaryTime").textContent =
            timeInput.value || "Not selected";
    });

    // Ringkasan kursi
    seatsInput.addEventListener("input", function () {
        document.getElementById("summarySeats").textContent =
            seatsInput.value;
    });

    // Ringkasan durasi
    durationInput.addEventListener("change", function () {
        document.getElementById("summaryDuration").textContent =
            durationInput.value + " Hour";
    });

    // Tombol Continue
    bookingForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!bookingForm.reportValidity()) {
            return;
        }

        const booking = {
            restaurant: "Dapoer Mantab",
            date: dateInput.value,
            time: timeInput.value,
            seats: seatsInput.value,
            duration: durationInput.value,
            notes: document.getElementById("notes").value
        };

        localStorage.setItem(
            "layapBooking",
            JSON.stringify(booking)
        );

        window.location.href = "captcha.html";
    });

});
