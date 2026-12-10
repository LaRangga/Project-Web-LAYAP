/**
 * GYRO — Create / Edit Restaurant Page Controller
 * Handles form validation, live photo upload preview, and persisting
 * new or edited restaurant profiles.
 */

(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const isEditMode = params.get('mode') === 'edit';

  const form = document.getElementById('createRestaurantForm');
  const pageTitle = document.getElementById('formPageTitle');
  const pageSubtitle = document.getElementById('formPageSubtitle');
  const submitBtn = document.getElementById('btnSubmitRestaurant');

  const inputName = document.getElementById('restInputName');
  const inputCuisine = document.getElementById('restInputCuisine');
  const inputDesc = document.getElementById('restInputDesc');
  const inputAddress = document.getElementById('restInputAddress');
  const inputPhone = document.getElementById('restInputPhone');
  const inputEmail = document.getElementById('restInputEmail');
  const inputTotalSeats = document.getElementById('restInputTotalSeats');
  const inputAvailSeats = document.getElementById('restInputAvailSeats');
  const inputMaxSeats = document.getElementById('restInputMaxSeats');
  const inputMaxDuration = document.getElementById('restInputMaxDuration');
  const inputGrace = document.getElementById('restInputGrace');
  const inputRules = document.getElementById('restInputRules');

  const photoFileInput = document.getElementById('photoFileInput');
  const btnUploadPhotos = document.getElementById('btnUploadPhotos');
  const uploadCountLabel = document.getElementById('uploadCountLabel');
  const mainPhotoBox = document.getElementById('mainPhotoBox');
  const addPhotoBox1 = document.getElementById('addPhotoBox1');
  const addPhotoBox2 = document.getElementById('addPhotoBox2');
  const mainPhotoPreview = document.getElementById('mainPhotoPreview');
  const addPhotoPreview1 = document.getElementById('addPhotoPreview1');
  const addPhotoPreview2 = document.getElementById('addPhotoPreview2');

  let uploadedPhotos = [];

  function setPreviewImage(imgEl, src) {
    if (!imgEl || !src) return;
    imgEl.src = src;
    imgEl.classList.remove('is-placeholder');
    imgEl.classList.add('is-preview');
  }

  // Pre-fill when editing existing restaurant
  if (isEditMode) {
    const state = window.GyroAPI.loadState();
    const rest =
      state.restaurants.find(function (r) {
        return Number(r.id) === Number(state.activeRestaurantId);
      }) || state.restaurants[0];

    if (rest) {
      pageTitle.textContent = 'Edit your restaurant';
      pageSubtitle.textContent = 'Update your restaurant profile, capacity, and reservation rules.';
      submitBtn.textContent = 'Save Changes';

      inputName.value = rest.name || '';
      inputCuisine.value = rest.cuisine_type || '';
      inputDesc.value = rest.description || '';
      inputAddress.value = rest.address || '';
      inputPhone.value = rest.phone || '';
      inputEmail.value = rest.email || '';
      inputTotalSeats.value = rest.total_seats || 40;
      inputAvailSeats.value = rest.available_seats || 0;
      inputMaxSeats.value = String(rest.max_seats_per_reservation || 6);
      inputMaxDuration.value = String(rest.max_duration_minutes || 120);
      inputGrace.value = String(rest.grace_period_minutes || 15);
      inputRules.value = rest.rules || '';

      if (rest.main_photo) {
        setPreviewImage(mainPhotoPreview, rest.main_photo);
        uploadedPhotos[0] = rest.main_photo;
      }
      if (rest.photos && rest.photos[0]) {
        setPreviewImage(addPhotoPreview1, rest.photos[0]);
        uploadedPhotos[1] = rest.photos[0];
      }
      if (rest.photos && rest.photos[1]) {
        setPreviewImage(addPhotoPreview2, rest.photos[1]);
        uploadedPhotos[2] = rest.photos[1];
      }
    }
  }

  // Trigger file picker from button or placeholder boxes
  function triggerUpload() {
    if (photoFileInput) photoFileInput.click();
  }

  if (btnUploadPhotos) btnUploadPhotos.addEventListener('click', triggerUpload);
  if (mainPhotoBox) mainPhotoBox.addEventListener('click', triggerUpload);
  if (addPhotoBox1) addPhotoBox1.addEventListener('click', triggerUpload);
  if (addPhotoBox2) addPhotoBox2.addEventListener('click', triggerUpload);

  function compressImageDataUrl(dataUrl, maxWidth, quality, callback) {
    const img = new Image();
    img.onload = function () {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        callback(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      try {
        callback(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        callback(dataUrl);
      }
    };
    img.onerror = function () {
      callback(dataUrl);
    };
    img.src = dataUrl;
  }

  if (photoFileInput) {
    photoFileInput.addEventListener('change', function () {
      const files = Array.prototype.slice.call(photoFileInput.files || []).slice(0, 5);
      if (!files.length) return;

      uploadedPhotos = [];
      let loaded = 0;

      files.forEach(function (file, idx) {
        const reader = new FileReader();
        reader.onload = function (ev) {
          compressImageDataUrl(ev.target.result, 800, 0.72, function (compressed) {
            uploadedPhotos[idx] = compressed;
            if (idx === 0) setPreviewImage(mainPhotoPreview, compressed);
            if (idx === 1) setPreviewImage(addPhotoPreview1, compressed);
            if (idx === 2) setPreviewImage(addPhotoPreview2, compressed);
            loaded++;
            if (loaded === files.length && uploadCountLabel) {
              uploadCountLabel.textContent = files.length + ' photo(s) ready';
            }
          });
        };
        reader.readAsDataURL(file);
      });
    });
  }

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      const name = inputName.value.trim();
      const cuisine = inputCuisine.value.trim();
      const description = inputDesc.value.trim();
      const address = inputAddress.value.trim();
      const phone = inputPhone.value.trim();
      const email = inputEmail.value.trim();
      const totalSeats = parseInt(inputTotalSeats.value, 10);
      const availSeats = parseInt(inputAvailSeats.value, 10);

      if (!name || !address || !phone || !email) {
        window.GyroAPI.showToast('Please complete the restaurant name, address, phone, and email.', 'warning');
        return;
      }
      if (isNaN(totalSeats) || totalSeats < 1) {
        window.GyroAPI.showToast('Total Seats must be at least 1.', 'warning');
        inputTotalSeats.focus();
        return;
      }
      if (isNaN(availSeats) || availSeats < 0 || availSeats > totalSeats) {
        window.GyroAPI.showToast('Available Seats must be between 0 and Total Seats.', 'warning');
        inputAvailSeats.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        window.GyroAPI.showToast('Please enter a valid restaurant email.', 'warning');
        inputEmail.focus();
        return;
      }

      if (isEditMode) {
        window.GyroAPI.showToast('Editing an existing restaurant is not connected to the database yet.', 'warning');
        return;
      }

      submitBtn.disabled = true;
      const originalText = submitBtn.textContent;
      submitBtn.textContent = 'Saving to database...';

      try {
        const session = await window.GyroAPI.apiFetch('api/session_check.php', { method: 'GET' });
        if (!session.ok || !session.data || session.data.role !== 'owner') {
          window.GyroAPI.showToast('Please log in with an Owner account first.', 'warning');
          window.setTimeout(function () { window.location.href = 'owner-login.html'; }, 700);
          return;
        }

        const result = await window.GyroAPI.apiFetch('api/create_restaurant.php', {
          method: 'POST',
          body: {
            name: name,
            cuisine_type: cuisine,
            description: description,
            address: address,
            contact_phone: phone,
            contact_email: email,
            estimated_seat_capacity: totalSeats,
            estimated_available_seats: availSeats,
            max_seats_per_reservation: parseInt(inputMaxSeats.value, 10),
            max_duration_minutes: parseInt(inputMaxDuration.value, 10),
            grace_period_minutes: parseInt(inputGrace.value, 10),
            reservation_rules: inputRules.value.trim()
          }
        });

        if (!result.ok || !result.data) {
          window.GyroAPI.showToast(result.message || 'Failed to save restaurant.', 'warning');
          return;
        }

        const row = result.data;
        const state = window.GyroAPI.loadState();
        const normalized = {
          id: row.id,
          owner_id: row.owner_id,
          name: row.name,
          cuisine_type: row.cuisine_type || cuisine,
          description: row.description || description,
          address: row.address,
          phone: row.contact_phone || phone,
          email: row.contact_email || email,
          total_seats: Number(row.estimated_seat_capacity || totalSeats),
          available_seats: Number(row.estimated_available_seats ?? availSeats),
          max_seats_per_reservation: Number(row.max_seats_per_reservation || inputMaxSeats.value),
          max_duration_minutes: Number(row.max_duration_minutes || inputMaxDuration.value),
          grace_period_minutes: Number(row.grace_period_minutes || inputGrace.value),
          rules: row.reservation_rules || inputRules.value.trim(),
          status: row.status || 'active',
          created_at: row.created_at || new Date().toISOString(),
          main_photo: '',
          photos: [],
          stats: { total_reservations: 0, this_month: 0, average_rating: 0, reviews_count: 0 }
        };
        state.mode = 'live';
        state.restaurants = [normalized].concat((state.restaurants || []).filter(function (r) {
          return String(r.id) !== String(normalized.id);
        }));
        state.activeRestaurantId = normalized.id;
        window.GyroAPI.saveState(state);

        window.GyroAPI.showToast('Restaurant saved successfully to Supabase!', 'success');
        window.setTimeout(function () {
          window.location.href = 'owner-restaurant.html';
        }, 650);
      } catch (error) {
        window.GyroAPI.showToast('An unexpected error occurred while saving the restaurant.', 'warning');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  window.GyroAPI.initSidebarShell();
})();
