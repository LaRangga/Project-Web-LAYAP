
document.addEventListener("DOMContentLoaded", function () {

    const bookingForm = document.getElementById("bookingForm");

    const dateInput = document.getElementById("bookingDate");
    const timeInput = document.getElementById("bookingTime");
    const seatsInput = document.getElementById("seats");
    const durationInput = document.getElementById("duration");

    // Mengambil restoran yang dipilih dari Home
    const selectedRestaurant = JSON.parse(
        localStorage.getItem("selectedRestaurant") || "null"
    );

    if (!selectedRestaurant) {
        alert("Silakan pilih restoran terlebih dahulu!");
        window.location.href = "home.html";
        return;
    }

    if (!bookingForm) {
        console.error("Form booking tidak ditemukan!");
        return;
    }

    // Menampilkan informasi restoran
    document.getElementById("bookingSubtitle").textContent =
        selectedRestaurant.name + " - " + selectedRestaurant.location;

    document.getElementById("bookingImage").src =
        selectedRestaurant.image;

    document.getElementById("bookingImage").alt =
        selectedRestaurant.name;

    document.getElementById("bookingRestaurantName").textContent =
        selectedRestaurant.name;

    document.getElementById("bookingLocation").textContent =
        selectedRestaurant.location;

    document.getElementById("bookingRating").textContent =
        selectedRestaurant.rating;

    document.getElementById("bookingDescription").textContent =
        selectedRestaurant.description;

    document.getElementById("summaryRestaurant").textContent =
        selectedRestaurant.name;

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
            restaurant_id: selectedRestaurant.id,
            restaurant: selectedRestaurant.name,
            restaurantInfo: selectedRestaurant,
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

