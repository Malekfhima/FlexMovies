-- MovieFlix schema for Supabase (PostgreSQL)
-- Run in Supabase SQL editor.

create table if not exists public.users (
  id bigserial primary key,
  username varchar(50) unique not null,
  email varchar(100) unique not null,
  password text not null,
  avatar text,
  bio text,
  role text not null default 'spectateur' check (role in ('admin','spectateur','moderateur')),
  is_active boolean not null default true,
  last_login timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.genres (
  id bigserial primary key,
  name text not null,
  slug text unique not null,
  description text
);

create table if not exists public.movies (
  id bigserial primary key,
  type text not null default 'movie' check (type in ('movie','series')),
  title text not null,
  description text not null,
  year integer not null,
  genre text,
  duration text,
  director text,
  cast text,
  poster_path text not null,
  trailer_url text,
  link text,
  rating numeric(3,1) default 0,
  views_count integer default 0,
  featured boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists movies_year_idx on public.movies(year);
create index if not exists movies_featured_idx on public.movies(featured);
create index if not exists movies_rating_idx on public.movies(rating);
create index if not exists movies_created_at_idx on public.movies(created_at);
create index if not exists movies_type_idx on public.movies(type);

create table if not exists public.movie_genres (
  movie_id bigint references public.movies(id) on delete cascade,
  genre_id bigint references public.genres(id) on delete cascade,
  primary key (movie_id, genre_id)
);

create table if not exists public.favorites (
  id bigserial primary key,
  user_id bigint references public.users(id) on delete cascade,
  movie_id bigint references public.movies(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, movie_id)
);

create table if not exists public.reviews (
  id bigserial primary key,
  user_id bigint references public.users(id) on delete cascade,
  movie_id bigint references public.movies(id) on delete cascade,
  content text,
  rating integer not null default 5,
  is_approved boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, movie_id)
);
create index if not exists reviews_movie_approved_idx on public.reviews(movie_id, is_approved);

create table if not exists public.watchlist (
  id bigserial primary key,
  user_id bigint references public.users(id) on delete cascade,
  movie_id bigint references public.movies(id) on delete cascade,
  added_at timestamptz default now(),
  watched boolean default false,
  unique (user_id, movie_id)
);

create table if not exists public.seasons (
  id bigserial primary key,
  movie_id bigint references public.movies(id) on delete cascade,
  number integer not null,
  title text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (movie_id, number)
);

create table if not exists public.episodes (
  id bigserial primary key,
  season_id bigint references public.seasons(id) on delete cascade,
  number integer not null,
  title text not null,
  description text,
  duration text,
  link text,
  thumbnail_path text,
  views_count integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (season_id, number)
);

create table if not exists public.episode_progress (
  id bigserial primary key,
  user_id bigint references public.users(id) on delete cascade,
  episode_id bigint references public.episodes(id) on delete cascade,
  position_seconds integer default 0,
  duration_seconds integer,
  completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, episode_id)
);

create table if not exists public.admin_activity_logs (
  id bigserial primary key,
  admin_id bigint references public.users(id) on delete cascade,
  action text not null,
  subject_type text,
  subject_id bigint,
  description text,
  meta jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists aal_admin_created_idx on public.admin_activity_logs(admin_id, created_at);
create index if not exists aal_subject_idx on public.admin_activity_logs(subject_type, subject_id);

-- Storage buckets (run in dashboard or via SQL)
insert into storage.buckets (id, name, public) values ('posters','posters',true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('avatars','avatars',true) on conflict do nothing;
