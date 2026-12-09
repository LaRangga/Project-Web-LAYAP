
document.addEventListener("DOMContentLoaded", function () {

    const reviewForm = document.getElementById("reviewForm");
    const reviewText = document.getElementById("reviewText");

    // Mengambil data restoran yang dipilih
    const selectedRestaurant = JSON.parse(
        localStorage.getItem("selectedRestaurant") || "null"
    );

    const booking = JSON.parse(
        localStorage.getItem("layapBooking") || "null"
    );

    const restaurantInfo =
        selectedRestaurant || booking?.restaurantInfo || {};

    const restaurantName =
        restaurantInfo.name || booking?.restaurant || "Restoran";

    const restaurantLocation =
        restaurantInfo.location || "Surabaya";

    // Menampilkan informasi restoran
    document.getElementById("reviewRestaurantName").textContent =
        restaurantName;

    document.getElementById("reviewRestaurantLocation").textContent =
        restaurantLocation;

    document.getElementById("reviewSubtitle").textContent =
        "Share your feedback about " + restaurantName + ".";

    // Menyimpan review
    reviewForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const selectedRating = document.querySelector(
            'input[name="rating"]:checked'
        );

        if (!selectedRating) {
            alert("Silakan pilih rating terlebih dahulu!");
            return;
        }

        const booking = JSON.parse(localStorage.getItem('layapBooking') || 'null');
        if (!booking || !booking.reservation_id) { alert('ID reservasi tidak ditemukan. Review hanya dapat dikirim setelah reservasi tersimpan.'); return; }
        LayapAPI.createReview({ reservation_id: booking.reservation_id, rating: Number(selectedRating.value), comment: reviewText.value })
          .then(function (result) {
            if (!result.ok) { alert(result.message || 'Review gagal dikirim.'); return; }
            alert('Thank you! Your review has been submitted.');
            window.location.href = 'home.html';
          });
    });

});

