-- Data contoh Project Web LAYAP
-- Jalankan SETELAH schema.sql
-- Semua data di bawah ini HANYA contoh.

-- Akun owner contoh (password_hash palsu, tidak bisa dipakai untuk login)
INSERT INTO public.users (id, email, password_hash, role, full_name, phone)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'owner.contoh@example.com',
  'HASH_CONTOH_TIDAK_VALID',
  'owner',
  'Owner Contoh',
  '081200000000'
);

-- Restoran contoh
INSERT INTO public.restaurants (
  owner_id, name, description, address,
  contact_phone, contact_email, reservation_rules,
  estimated_seat_capacity, status, cuisine_type,
  estimated_available_seats, max_seats_per_reservation,
  max_duration_minutes, grace_period_minutes
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'AYCE Surabaya',
  'Menyediakan makanan dan minuman yang sangat fresh untuk dihabiskan.',
  'Keputih Permai, Surabaya Timur',
  '081200000001',
  'restoran.contoh@example.com',
  'Dilarang lebih dari 2 jam',
  20,
  'active',
  'All You Can Eat',
  10,
  2,
  120,
  15
);
