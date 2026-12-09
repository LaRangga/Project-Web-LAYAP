
document.addEventListener("DOMContentLoaded", function () {

    // Mengambil data restoran yang dipilih dari Home
    const restaurant = JSON.parse(
        localStorage.getItem("selectedRestaurant") || "null"
    );

    if (!restaurant) {
        alert("Silakan pilih restoran terlebih dahulu!");
        window.location.href = "home.html";
        return;
    }

    // Menampilkan informasi restoran
    document.getElementById("detailName").textContent =
        restaurant.name;

    document.getElementById("detailLocation").textContent =
        restaurant.location;

    document.getElementById("detailImage").src =
        restaurant.image;

    document.getElementById("detailImage").alt =
        restaurant.name;

    document.getElementById("detailCuisine").textContent =
        restaurant.location.split("·")[0].trim();

    document.getElementById("detailAddress").textContent =
        restaurant.location;

    document.getElementById("detailRating").textContent =
        restaurant.rating;

    document.getElementById("detailStatus").textContent =
        restaurant.status;

    document.getElementById("detailDescription").textContent =
        restaurant.description;

    document.getElementById("detailSeats").textContent =
        restaurant.seats.replace(" seats available", "");

    document.getElementById("detailOpenStatus").textContent =
        restaurant.status === "Open"
            ? "● Open for Reservation"
            : "● Fully Booked";

    document.getElementById("detailCapacity").textContent =
        "Not specified";

});
