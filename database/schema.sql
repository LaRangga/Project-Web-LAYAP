-- Skema database Project Web LAYAP (Supabase / PostgreSQL)
-- Jalankan di Supabase: SQL Editor -> New query -> paste -> Run

-- =========================
-- Tipe enum
-- =========================
CREATE TYPE public.user_role AS ENUM ('finder', 'owner');
CREATE TYPE public.restaurant_status AS ENUM ('active', 'inactive', 'full');
CREATE TYPE public.reservation_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled', 'completed');

-- =========================
-- Sequence kode booking
-- =========================
CREATE SEQUENCE public.booking_code_seq;

-- =========================
-- Tabel
-- =========================
CREATE TABLE public.users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email character varying NOT NULL,
  password_hash character varying NOT NULL,
  role public.user_role,
  full_name character varying NOT NULL,
  phone character varying,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

CREATE TABLE public.restaurants (
  id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
  owner_id uuid NOT NULL,
  name character varying NOT NULL,
  description text,
  address text NOT NULL,
  latitude numeric,
  longitude numeric,
  contact_phone character varying,
  contact_email character varying,
  reservation_rules text,
  estimated_seat_capacity integer NOT NULL,
  status public.restaurant_status NOT NULL DEFAULT 'active'::restaurant_status,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_at timestamp without time zone,
  cuisine_type character varying,
  city character varying,
  estimated_available_seats integer,
  max_seats_per_reservation integer NOT NULL DEFAULT 6,
  max_duration_minutes integer NOT NULL DEFAULT 120,
  grace_period_minutes integer NOT NULL DEFAULT 15,
  logo_url text,
  instagram_handle character varying,
  CONSTRAINT restaurants_pkey PRIMARY KEY (id),
  CONSTRAINT restaurants_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id)
);

CREATE TABLE public.restaurant_images (
  id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
  restaurant_id integer NOT NULL,
  image_url text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  sort_order integer NOT NULL DEFAULT 0,
  CONSTRAINT restaurant_images_pkey PRIMARY KEY (id),
  CONSTRAINT restaurant_images_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id)
);

CREATE TABLE public.menu_categories (
  id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
  restaurant_id integer NOT NULL,
  name character varying NOT NULL,
  CONSTRAINT menu_categories_pkey PRIMARY KEY (id),
  CONSTRAINT menu_categories_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id)
);

CREATE TABLE public.menus (
  id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
  restaurant_id integer NOT NULL,
  category_id integer,
  name character varying NOT NULL,
  description text,
  price numeric,
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_at timestamp without time zone,
  CONSTRAINT menus_pkey PRIMARY KEY (id),
  CONSTRAINT menus_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id),
  CONSTRAINT menus_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.menu_categories(id)
);

CREATE TABLE public.reservations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  booking_code character varying NOT NULL DEFAULT ('RSV-'::text || lpad((nextval('booking_code_seq'::regclass))::text, 5, '0'::text)) UNIQUE,
  finder_id uuid NOT NULL,
  restaurant_id integer NOT NULL,
  seat_count integer NOT NULL,
  reservation_date date NOT NULL,
  start_time time without time zone NOT NULL,
  duration_minutes integer NOT NULL,
  notes text,
  status public.reservation_status NOT NULL DEFAULT 'pending'::reservation_status,
  captcha_verified boolean NOT NULL DEFAULT false,
  owner_response_notes text,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  updated_at timestamp without time zone,
  reservation_no integer GENERATED ALWAYS AS IDENTITY NOT NULL UNIQUE,
  CONSTRAINT reservations_pkey PRIMARY KEY (id),
  CONSTRAINT reservations_finder_id_fkey FOREIGN KEY (finder_id) REFERENCES public.users(id),
  CONSTRAINT reservations_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id)
);

CREATE TABLE public.reviews (
  id integer GENERATED ALWAYS AS IDENTITY NOT NULL,
  reservation_id uuid NOT NULL UNIQUE,
  finder_id uuid NOT NULL,
  restaurant_id integer NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT reviews_pkey PRIMARY KEY (id),
  CONSTRAINT reviews_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES public.reservations(id),
  CONSTRAINT reviews_finder_id_fkey FOREIGN KEY (finder_id) REFERENCES public.users(id),
  CONSTRAINT reviews_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id)
);

CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  reservation_id uuid,
  type character varying NOT NULL,
  title character varying NOT NULL,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp without time zone NOT NULL DEFAULT now(),
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT notifications_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES public.reservations(id)
);
