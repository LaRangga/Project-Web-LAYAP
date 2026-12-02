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
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const name = inputName.value.trim();
      const cuisine = inputCuisine.value.trim();
      const description = inputDesc.value.trim();
      const address = inputAddress.value.trim();
      const phone = inputPhone.value.trim();
      const email = inputEmail.value.trim();
      const totalSeats = parseInt(inputTotalSeats.value, 10);
      const availSeats = parseInt(inputAvailSeats.value, 10);

      if (!name || !cuisine || !description || !address || !phone || !email) {
        window.GyroAPI.showToast('Please fill in all Basic Information fields.', 'warning');
        return;
      }

      if (isNaN(totalSeats) || totalSeats < 1) {
        window.GyroAPI.showToast('Total Seats must be at least 1.', 'warning');
        inputTotalSeats.focus();
        return;
      }

      if (isNaN(availSeats) || availSeats < 0 || availSeats > totalSeats) {
        window.GyroAPI.showToast('Estimated Available Seats must be between 0 and Total Seats.', 'warning');
        inputAvailSeats.focus();
        return;
      }

      const state = window.GyroAPI.loadState();

      if (isEditMode) {
        const target = state.restaurants.find(function (r) {
          return Number(r.id) === Number(state.activeRestaurantId);
        });
        if (target) {
          target.name = name;
          target.cuisine_type = cuisine;
          target.description = description;
          target.address = address;
          target.phone = phone;
          target.email = email;
          target.total_seats = totalSeats;
          target.available_seats = availSeats;
          target.max_seats_per_reservation = parseInt(inputMaxSeats.value, 10);
          target.max_duration_minutes = parseInt(inputMaxDuration.value, 10);
          target.grace_period_minutes = parseInt(inputGrace.value, 10);
          target.rules = inputRules.value.trim();
          if (uploadedPhotos[0]) target.main_photo = uploadedPhotos[0];
          if (uploadedPhotos.length > 1) {
            target.photos = uploadedPhotos.slice(1).concat(target.photos || []).slice(0, 4);
          }
        }
        window.GyroAPI.saveState(state);
        window.GyroAPI.showToast('Restaurant profile updated successfully!', 'success');
      } else {
        const newId =
          state.restaurants.reduce(function (max, r) {
            return Math.max(max, Number(r.id) || 0);
          }, 0) + 1;

        const newRest = {
          id: newId,
          owner_id: (state.session && state.session.id) || 'owner-demo-001',
          owner_name: (state.session && state.session.full_name) || 'Restaurant Owner',
          name: name,
          cuisine_type: cuisine,
          description: description,
          address: address,
          phone: phone,
          email: email,
          total_seats: totalSeats,
          available_seats: availSeats,
          max_seats_per_reservation: parseInt(inputMaxSeats.value, 10),
          max_duration_minutes: parseInt(inputMaxDuration.value, 10),
          grace_period_minutes: parseInt(inputGrace.value, 10),
          rules: inputRules.value.trim(),
          status: 'active',
          is_new: true,
          created_at: new Date().toISOString().slice(0, 10),
          main_photo: uploadedPhotos[0] || '',
          photos: uploadedPhotos.length > 1 ? uploadedPhotos.slice(1) : [],
          stats: {
            total_reservations: 0,
            this_month: 0,
            average_rating: 0,
            reviews_count: 0
          }
        };

        state.restaurants.unshift(newRest);
        state.activeRestaurantId = newId;

        // Sync owner phone/profile into Users list so Admin -> Users & Owners stays consistent
        if (state.session && state.session.email) {
          const existingOwner = (state.users || []).find(function (u) {
            return String(u.email || '').toLowerCase() === String(state.session.email).toLowerCase();
          });
          if (existingOwner) {
            if (!existingOwner.phone && phone) existingOwner.phone = phone;
            existingOwner.role = existingOwner.role || 'owner';
          } else if (state.session.role !== 'admin') {
            state.users.unshift({
              id: state.session.id || 'owner-' + Date.now(),
              full_name: state.session.full_name || 'Restaurant Owner',
              email: state.session.email,
              phone: state.session.phone || phone || '',
              role: 'owner',
              status: 'active',
              created_at: new Date().toISOString().slice(0, 10)
            });
          }
        } else if (email) {
          const existingByRestEmail = (state.users || []).some(function (u) {
            return String(u.email || '').toLowerCase() === email.toLowerCase();
          });
          if (!existingByRestEmail) {
            state.users.unshift({
              id: newRest.owner_id,
              full_name: newRest.owner_name,
              email: email,
              phone: phone || '',
              role: 'owner',
              status: 'active',
              created_at: new Date().toISOString().slice(0, 10)
            });
          }
        }

        window.GyroAPI.saveState(state);
        window.GyroAPI.showToast('Restaurant "' + name + '" created successfully!', 'success');
      }

      window.setTimeout(function () {
        window.location.href = 'owner-restaurant.html';
      }, 650);
    });
  }

  window.GyroAPI.initSidebarShell();
})();
