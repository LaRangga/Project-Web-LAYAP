
document.addEventListener("DOMContentLoaded", function () {

    const reviewForm = document.getElementById("reviewForm");
    const reviewText = document.getElementById("reviewText");

    reviewForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const selectedRating = document.querySelector(
            'input[name="rating"]:checked'
        );

        if (!selectedRating) {
            alert("Silakan pilih rating terlebih dahulu!");
            return;
        }

        const review = {
            restaurant: "Dapoer Mantab",
            rating: selectedRating.value,
            comment: reviewText.value,
            date: new Date().toLocaleDateString("id-ID")
        };

        const reviews = JSON.parse(
            localStorage.getItem("layapReviews") || "[]"
        );

        reviews.push(review);

        localStorage.setItem(
            "layapReviews",
            JSON.stringify(reviews)
        );

        alert("Thank you! Your review has been submitted.");

        window.location.href = "home.html";
    });

});
