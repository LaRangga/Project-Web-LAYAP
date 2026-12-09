# LAYAP integration build (working copy)

## Folder layout
- `/user` contains the User frontend from `feat/frontend-user`.
- `/pages`, `/js`, `/css`, `/assets`, `/api`, `/config` contain the Owner/Admin frontend and PHP backend.
- `/api` uses the backend files from `Project-Web-LAYAP-backend-gyro.zip`.

## Required local setup
1. Copy this folder into `C:\xampp\htdocs\` (for example `C:\xampp\htdocs\Gyro-LAYAP-Integrated`).
2. Copy your existing private `config\supabase.php` from your current Gyro project into this folder's `config\supabase.php`. Do not upload or commit it.
3. If you no longer have that file, copy `config\supabase.example.php` to `config\supabase.php` and fill the URL and server-side service-role key.
4. Start Apache in XAMPP and open `http://localhost/Gyro-LAYAP-Integrated/`.

The `SUPABASE_KEY` compatibility alias is supplied in the example because some original endpoints use that constant while others use `SUPABASE_SECRET_KEY`.

## Changes included
- User registration now waits for role selection and writes `finder` or `owner` to the PHP registration API.
- User login now authenticates against `api/login.php` and uses the PHP session.
- User home loads active restaurants from `api/restaurants.php` and keeps the existing local images as fallbacks.
- User booking is sent to `api/create_reservation.php` after the CAPTCHA confirmation.
- Owner registration sends `role: owner` and logs in against the PHP API.
- Owner dashboard loads its own restaurants and reservations from the backend.
- `api/reservations.php` now returns finder-owned reservations for finder sessions and reservations for restaurants owned by the logged-in owner for owner sessions.
- Added `api/owner_restaurants.php` to scope the Owner dashboard to that owner's restaurants.

## Still requires database/schema verification
- Owner create/edit restaurant currently remains on the frontend's local state; the supplied backend ZIP has no create/update restaurant endpoint.
- Menu creation/editing and photo upload are not wired to Supabase in this integration build.
- Review API requires a confirmed reservation whose scheduled end time has passed, so a review immediately after booking will correctly be rejected by the existing backend rules.
- The live integration cannot be tested until your private `config/supabase.php` is copied into this folder and Apache is run locally.

## Safety
Never expose the Supabase service-role key in JavaScript, HTML, screenshots, or GitHub. Keep `config/supabase.php` private.
