document.addEventListener('DOMContentLoaded', async function () {
  const form = document.getElementById('profileForm');
  const nameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const roleInput = document.getElementById('role');
  const message = document.getElementById('profileMessage');
  const saveButton = document.getElementById('saveButton');
  let original = null;
  const initials = name => String(name || 'U').trim().split(/\s+/).slice(0,2).map(part => part[0] || '').join('').toUpperCase();
  function showMessage(text, error) { message.textContent = text; message.classList.toggle('error', !!error); }
  function fill(profile) {
    original = { full_name: profile.full_name || '', email: profile.email || '', phone: profile.phone || '', role: profile.role || 'finder' };
    nameInput.value = original.full_name; emailInput.value = original.email;
    phoneInput.value = original.phone; roleInput.value = original.role === 'finder' ? 'Finder' : 'Owner';
    document.getElementById('profileDisplayName').textContent = original.full_name || 'Your profile';
    document.getElementById('profileDisplayEmail').textContent = original.email;
    document.getElementById('avatarInitials').textContent = initials(original.full_name);
    document.getElementById('roleBadge').textContent = original.role.toUpperCase();
  }
  const session = await LayapAPI.session();
  if (!session.ok) { window.location.href = 'login.html'; return; }
  const result = await LayapAPI.profile();
  if (!result.ok || !result.data) { showMessage(result.message || 'Could not load your profile.', true); return; }
  fill(result.data);
  document.getElementById('resetButton').addEventListener('click', () => { if (original) fill(original); showMessage('', false); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const full_name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    if (!full_name) { showMessage('Full name is required.', true); nameInput.focus(); return; }
    saveButton.disabled = true; saveButton.textContent = 'Saving...'; showMessage('', false);
    const saved = await LayapAPI.updateProfile({ full_name, phone });
    saveButton.disabled = false; saveButton.textContent = 'Save changes';
    if (!saved.ok || !saved.data) { showMessage(saved.message || 'Could not save profile.', true); return; }
    fill(saved.data); showMessage('Your profile has been updated successfully.', false);
  });
  const logout = document.getElementById('logoutButton');
  logout.addEventListener('click', async event => { event.preventDefault(); await LayapAPI.logout(); window.location.href = 'login.html'; });
});
