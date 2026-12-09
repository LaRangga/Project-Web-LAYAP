
document.addEventListener('DOMContentLoaded', async function () {
    const grid = document.getElementById('restaurantGrid');
    const count = document.getElementById('resultCount');
    const search = document.getElementById('searchInput');
    const searchForm = document.getElementById('searchForm');
    const noResults = document.getElementById('noResults');

    let restaurants = [];

    const fallbackImages = [
        'images/Dapoer-Mantab.png',
        'images/Koga Space.png',
        "images/Se'Iseindonesia.png",
        'images/Ikan Bakar Keputih.png',
        'images/Warung Taburai.jpg.jpeg',
        'images/Pondasi.jpg.jpeg'
    ];

    // Mengamankan teks sebelum dimasukkan ke HTML
    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, function (char) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[char];
        });
    }

    // Menampilkan daftar restoran
    function render(list) {
        if (!grid) return;

        grid.innerHTML = list.map(function (r, i) {
            const available = Number(
                r.available_seats ??
                r.seat_count_available ??
                r.estimated_available_seats ??
                r.total_seats ??
                0
            );

            const isActive = String(r.status || 'active').toLowerCase() === 'active';
            const status = isActive ? 'Open' : 'Fully Booked';

            const image =
                r.main_photo ||
                r.image_url ||
                r.image ||
                fallbackImages[i % fallbackImages.length];

            const cuisine = r.cuisine_type || r.cuisine || 'Restaurant';
            const address = r.address || r.location || 'Location not provided';
            const rating = r.average_rating || r.rating || 'New';

            return `
                <article class="restaurant-card" data-id="${esc(r.id)}">
                    <img src="${esc(image)}" alt="${esc(r.name)}">

                    <div class="card-content">
                        <div class="restaurant-title">
                            <h3>${esc(r.name)}</h3>
                            <span class="status ${isActive ? 'open' : 'booked'}">
                                ${status}
                            </span>
                        </div>

                        <p class="location">
                            ${esc(cuisine)} · ${esc(address)}
                        </p>

                        <p class="rating">
                            ★ ${esc(rating)}
                            <span>${available} seats available</span>
                        </p>

                        <p class="description">
                            ${esc(r.description || 'Discover this restaurant and make a reservation.')}
                        </p>

                        <a
                            href="detail-restoran.html"
                            class="view-button"
                            data-restaurant-id="${esc(r.id)}"
                        >
                            View Restaurant
                        </a>
                    </div>
                </article>
            `;
        }).join('');

        if (count) {
            count.textContent = `Showing ${list.length} results`;
        }

        if (noResults) {
            noResults.hidden = list.length > 0;
        }
    }

    // Memeriksa sesi dan mengambil data restoran
    try {
        const session = await LayapAPI.session();

        if (
            !session.ok ||
            !session.data ||
            session.data.role !== 'finder'
        ) {
            window.location.href = 'login.html';
            return;
        }

        const result = await LayapAPI.restaurants();

        console.log('HASIL RESTORAN:', result);

        if (result.ok && Array.isArray(result.data)) {
            restaurants = result.data;
            render(restaurants);
        } else {
            console.error('Gagal mengambil data restoran:', result);
            render([]);
        }

    } catch (error) {
        console.error('Terjadi kesalahan:', error);
        render([]);
    }

    // Menyimpan restoran yang dipilih sebelum membuka detail
    if (grid) {
        grid.addEventListener('click', function (event) {
            const link = event.target.closest('[data-restaurant-id]');

            if (!link) return;

            const id = link.getAttribute('data-restaurant-id');

            const restaurant = restaurants.find(function (r) {
                return String(r.id) === String(id);
            });

            if (!restaurant) return;

            const selected = {
                ...restaurant,
                id: restaurant.id,
                name: restaurant.name,
                image:
                    restaurant.main_photo ||
                    restaurant.image_url ||
                    restaurant.image ||
                    fallbackImages[0],
                location: restaurant.address || restaurant.location || '',
                rating: restaurant.average_rating || restaurant.rating || 'New',
                status: restaurant.status === 'active' ? 'Open' : 'Fully Booked',
                description: restaurant.description || '',
                seats: String(
                    restaurant.available_seats ??
                    restaurant.estimated_available_seats ??
                    restaurant.total_seats ??
                    0
                ) + ' seats available'
            };

            localStorage.setItem(
                'selectedRestaurant',
                JSON.stringify(selected)
            );
        });
    }

    // Fungsi pencarian restoran
    function filterRestaurants() {
        const term = (search?.value || '').trim().toLowerCase();

        const filteredRestaurants = restaurants.filter(function (r) {
            const searchableText = [
                r.name,
                r.address,
                r.location,
                r.cuisine_type,
                r.cuisine,
                r.description
            ].join(' ').toLowerCase();

            return searchableText.includes(term);
        });

        render(filteredRestaurants);
    }

    // Tombol Search
    if (searchForm) {
        searchForm.addEventListener('submit', function (event) {
            event.preventDefault();
            filterRestaurants();
        });
    }

    // Pencarian langsung saat mengetik
    if (search) {
        search.addEventListener('input', filterRestaurants);
    }
});
