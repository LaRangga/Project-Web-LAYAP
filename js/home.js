
document.addEventListener("DOMContentLoaded", function () {

    // Mengambil semua tombol View Restaurant
    const viewButtons = document.querySelectorAll(".view-button");

    viewButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            // Mengambil informasi dari kartu restoran
            const card = button.closest(".restaurant-card");

            const restaurant = {
                name: card.querySelector("h3").textContent.trim(),
                image: card.querySelector("img").getAttribute("src"),
                location: card.querySelector(".location").textContent.trim(),
                rating: card.querySelector(".rating").textContent.trim(),
                status: card.querySelector(".status").textContent.trim(),
                description: card.querySelector(".description").textContent.trim(),
                seats: card.querySelector(".rating span").textContent.trim()
            };

            // Menyimpan restoran yang dipilih
            localStorage.setItem(
                "selectedRestaurant",
                JSON.stringify(restaurant)
            );

        });

    });

});
