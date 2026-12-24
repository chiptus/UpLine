-- Comprehensive seed data for festival voting app.
-- This file creates realistic test data for local development, and is also
-- re-applied against staging by scripts/sync-from-prod.sh as the final step
-- of every prod sync (idempotent, so safe to replay).


-- Create a test user for seeding data (this would normally be done via auth flow)
-- Using a predictable ID so we can reference it in test groups, votes, etc.
INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data,
  is_super_admin,
  role,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'test@example.com',
  '$2a$10$example_hash',
  now(),
  now(),
  now(),
  '{"username": "testuser"}',
  false,
  'authenticated',
  '',
  '',
  '',
  ''
) ON CONFLICT (id) DO NOTHING;

-- Explicitly (re)create the profile rather than relying on the handle_new_user
INSERT INTO public.profiles (id, username, email, completed_onboarding)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'testuser',
  'test@example.com',
  true
)
ON CONFLICT (id) DO UPDATE SET completed_onboarding = true;

-- GoTrue's OTP sign-in requires a matching auth.identities row for existing users.
INSERT INTO auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  jsonb_build_object('sub', '11111111-1111-1111-1111-111111111111', 'email', 'test@example.com'),
  'email',
  now(),
  now(),
  now()
) ON CONFLICT (id) DO NOTHING;

-- Grants the seeded user an admin role so admin-only integration tests
-- (e.g. commit-schedule's Deno tests) have a real admin user id to act as.
INSERT INTO public.admin_roles (user_id, role, created_by)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'admin',
  '11111111-1111-1111-1111-111111111111'
) ON CONFLICT (user_id, role) DO NOTHING;



-- Insert festival artists with realistic schedule (July 12-14, 2025)
INSERT INTO public.artists (
  id, name, description, stage, time_start, time_end, 
  added_by, spotify_url, soundcloud_url, created_at, slug
) VALUES 
  -- July 12, 2025 (Friday)
  ('a1111111-1111-1111-1111-111111111111', 'Maya Jane Coles', 'British DJ and producer known for her deep house and techno sets', 
   'Main Stage', '2025-07-12 22:00:00+00', '2025-07-12 23:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/1234567', 'https://soundcloud.com/mayajanecoles', now(), 'maya-jane-coles'),
  ('a2222222-2222-2222-2222-222222222222', 'Ben Böhmer', 'German melodic house and techno producer', 
   'Club Stage', '2025-07-12 20:00:00+00', '2025-07-12 21:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/2345678', 'https://soundcloud.com/benbohmer', now(), 'ben-bohmer'),
  ('a3333333-3333-3333-3333-333333333333', 'Kiara Scuro', 'Rising star in dark techno', 
   'Club Stage', '2025-07-12 23:30:00+00', '2025-07-13 01:00:00+00', '11111111-1111-1111-1111-111111111111',
   NULL, 'https://soundcloud.com/kiarascuro', now(), 'kiara-scuro'),
  ('a4444444-4444-4444-4444-444444444444', 'Nils Frahm', 'Ambient electronic composer and pianist', 
   'Ambient Garden', '2025-07-12 18:00:00+00', '2025-07-12 19:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/3456789', NULL, now(), 'nils-frahm'),
  ('a5555555-5555-5555-5555-555555555555', 'Charlotte de Witte', 'Belgian techno DJ and producer', 
   'Main Stage', '2025-07-13 01:00:00+00', '2025-07-13 02:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/4567890', 'https://soundcloud.com/charlottedewitte', now(), 'charlotte-de-witte'),
  -- July 13, 2025 (Saturday)
  ('a6666666-6666-6666-6666-666666666666', 'Stephan Bodzin', 'German techno producer and live performer', 
   'Main Stage', '2025-07-13 21:00:00+00', '2025-07-13 22:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/5678901', 'https://soundcloud.com/stephanbodzin', now(), 'stephan-bodzin'),
  ('a7777777-7777-7777-7777-777777777777', 'Lane 8', 'American deep house and progressive house producer', 
   'Main Stage', '2025-07-13 19:00:00+00', '2025-07-13 20:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/6789012', 'https://soundcloud.com/lane8music', now(), 'lane-8'),
  ('a8888888-8888-8888-8888-888888888888', 'Netsky', 'Belgian drum and bass producer', 
   'Club Stage', '2025-07-13 22:30:00+00', '2025-07-14 00:00:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/7890123', 'https://soundcloud.com/netsky', now(), 'netsky'),
  ('a9999999-9999-9999-9999-999999999999', 'Bonobo', 'British downtempo and electronic artist', 
   'Ambient Garden', '2025-07-13 17:00:00+00', '2025-07-13 18:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/8901234', 'https://soundcloud.com/bonobomusic', now(), 'bonobo'),
  ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Amelie Lens', 'Belgian techno DJ', 
   'Club Stage', '2025-07-14 00:00:00+00', '2025-07-14 01:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/9012345', 'https://soundcloud.com/amelielens', now(), 'amelie-lens'),
  -- July 14, 2025 (Sunday)
  ('aaaaaaa2-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maceo Plex', 'Cuban-American techno and house producer', 
   'Main Stage', '2025-07-14 20:00:00+00', '2025-07-14 21:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/0123456', 'https://soundcloud.com/maceoplex', now(), 'maceo-plex'),
  ('aaaaaaa3-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Paul Kalkbrenner', 'German techno producer and live act', 
   'Main Stage', '2025-07-14 22:00:00+00', '2025-07-14 23:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/1234567', 'https://soundcloud.com/paulkalkbrenner', now(), 'paul-kalkbrenner'),
  ('aaaaaaa4-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ott', 'British dub and psychedelic producer', 
   'Ambient Garden', '2025-07-14 16:00:00+00', '2025-07-14 17:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/2345678', 'https://soundcloud.com/ottsonic', now(), 'ott'),
  ('aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Hybrid Minds', 'British liquid drum and bass duo', 
   'Club Stage', '2025-07-14 19:00:00+00', '2025-07-14 20:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/3456789', 'https://soundcloud.com/hybridminds', now(), 'hybrid-minds'),
  ('aaaaaaa6-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Tourist', 'British electronic music producer', 
   'Club Stage', '2025-07-14 17:30:00+00', '2025-07-14 18:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/4567890', 'https://soundcloud.com/touristmusic', now(), 'tourist'),
  -- Additional artists for variety
  ('aaaaaaa7-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Four Tet', 'British electronic music producer', 
   'Ambient Garden', '2025-07-12 19:30:00+00', '2025-07-12 21:00:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/5678901', 'https://soundcloud.com/fourtet', now(), 'four-tet'),
  ('aaaaaaa8-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Moderat', 'German electronic music group', 
   'Main Stage', '2025-07-12 16:00:00+00', '2025-07-12 17:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/6789012', 'https://soundcloud.com/moderat-band', now(), 'moderat'),
  ('aaaaaaa9-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Disclosure', 'British electronic music duo', 
   'Main Stage', '2025-07-13 23:00:00+00', '2025-07-14 00:30:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/7890123', 'https://soundcloud.com/disclosure', now(), 'disclosure'),
  ('aaaaaaab-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Shpongle', 'British psychedelic electronic duo', 
   'Ambient Garden', '2025-07-13 20:30:00+00', '2025-07-13 22:00:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/8901234', 'https://soundcloud.com/shpongle', now(), 'shpongle'),
  ('aaaaaccc-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Floating Points', 'British electronic musician and neuroscientist', 
   'Club Stage', '2025-07-14 21:30:00+00', '2025-07-14 23:00:00+00', '11111111-1111-1111-1111-111111111111',
   'https://open.spotify.com/artist/9012345', 'https://soundcloud.com/floatingpoints', now(), 'floating-points');



-- Now insert artist-genre relationships
INSERT INTO public.artist_music_genres (artist_id, music_genre_id) VALUES
  ('a1111111-1111-1111-1111-111111111111', (SELECT id FROM music_genres WHERE name = 'House')),
  ('a2222222-2222-2222-2222-222222222222', (SELECT id FROM music_genres WHERE name = 'Progressive')),
  ('a3333333-3333-3333-3333-333333333333', (SELECT id FROM music_genres WHERE name = 'Techno')),
  ('a4444444-4444-4444-4444-444444444444', (SELECT id FROM music_genres WHERE name = 'Ambient')),
  ('a5555555-5555-5555-5555-555555555555', (SELECT id FROM music_genres WHERE name = 'Techno')),
  ('a6666666-6666-6666-6666-666666666666', (SELECT id FROM music_genres WHERE name = 'Techno')),
  ('a7777777-7777-7777-7777-777777777777', (SELECT id FROM music_genres WHERE name = 'Progressive')),
  ('a8888888-8888-8888-8888-888888888888', (SELECT id FROM music_genres WHERE name = 'Drum & Bass')),
  ('a9999999-9999-9999-9999-999999999999', (SELECT id FROM music_genres WHERE name = 'Downtempo')),
  ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Techno')),
  ('aaaaaaa2-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'House')),
  ('aaaaaaa3-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Techno')),
  ('aaaaaaa4-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Dub')),
  ('aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Drum & Bass')),
  ('aaaaaaa6-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Electronic')),
  ('aaaaaaa7-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Electronic')),
  ('aaaaaaa8-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Electronic')),
  ('aaaaaaa9-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'House')),
  ('aaaaaaab-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Experimental')),
  ('aaaaaccc-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (SELECT id FROM music_genres WHERE name = 'Experimental'));

-- Insert festival (with unique slug to avoid conflicts)
INSERT INTO public.festivals (id, name, slug, description, published, created_at, updated_at) VALUES 
  ('f1111111-1111-1111-1111-111111111111', '[TEST] Test festival', 'test', 'Electronic music festival in beautiful Portuguese countryside', true, now(), now());

-- Update festival info with description and sample data (festival_info record already created by migration trigger)
UPDATE public.festival_info 
SET info_text = '<p>Psychedelic music festival in Portugal</p><p>Experience three days of electronic music in the beautiful Portuguese countryside. From techno to ambient, house to drum & bass, this festival celebrates the diverse spectrum of electronic music culture.</p>',
    facebook_url = 'https://facebook.com/testfestival',
    instagram_url = 'https://instagram.com/testfestival',
    updated_at = now()
WHERE festival_id = 'f1111111-1111-1111-1111-111111111111';

-- Insert sample custom links for the festival
INSERT INTO public.custom_links (festival_id, title, url, display_order, created_at, updated_at) VALUES 
  ('f1111111-1111-1111-1111-111111111111', 'Website', 'https://testfestival.com', 0, now(), now()),
  ('f1111111-1111-1111-1111-111111111111', 'Tickets', 'https://testfestival.com/tickets', 1, now(), now()),
  ('f1111111-1111-1111-1111-111111111111', 'Transport', 'https://testfestival.com/travel', 2, now(), now());

-- Insert festival edition
-- phase_override pins the derived festival phase to "live" so e2e voting
-- tests stay stable regardless of how far the seeded 2025 dates drift into
-- the past relative to real wall-clock time (see ADR-0003, ADR-0004).
INSERT INTO public.festival_editions (id, festival_id, year, slug, name, description, location, start_date, end_date, published, schedule_reveal_level, phase_override, created_at, updated_at) VALUES
  ('e1111111-1111-1111-1111-111111111111', 'f1111111-1111-1111-1111-111111111111', 2025, '2025', '[TEST] Boom Festival 2025', 'The 2025 edition of Boom Festival', 'Idanha-a-Nova, Portugal', '2025-07-12', '2025-07-14', true, 'full', 'live', now(), now());

-- Insert stages
INSERT INTO public.stages (id, name, slug, festival_edition_id, created_at, updated_at) VALUES
  ('11111111-1111-1111-1111-11111111111a', 'Main Stage', 'main-stage', 'e1111111-1111-1111-1111-111111111111', now(), now()),
  ('22222222-2222-2222-2222-22222222222b', 'Club Stage', 'club-stage', 'e1111111-1111-1111-1111-111111111111', now(), now()),
  ('33333333-3333-3333-3333-33333333333c', 'Ambient Garden', 'ambient-garden', 'e1111111-1111-1111-1111-111111111111', now(), now());

-- Second festival + edition dedicated to Post-Festival phase e2e coverage
-- (rating.spec.ts). Kept separate from "Boom Festival 2025" above so the
-- voting suite's phase_override = 'live' never has to fight with the
-- rating suite's phase_override = 'post-festival' on the same row.
INSERT INTO public.festivals (id, name, slug, description, published, created_at, updated_at) VALUES
  ('f2222222-2222-2222-2222-222222222222', '[TEST] Post Festival Test', 'post-test', 'Festival edition used to test the Post-Festival retrospective rating UI', true, now(), now());

INSERT INTO public.festival_editions (id, festival_id, year, slug, name, description, location, start_date, end_date, published, schedule_reveal_level, phase_override, created_at, updated_at) VALUES
  ('e2222222-2222-2222-2222-222222222222', 'f2222222-2222-2222-2222-222222222222', 2025, '2025', '[TEST] Post Festival Test 2025', 'Edition pinned to the post-festival phase for rating e2e tests', 'Idanha-a-Nova, Portugal', '2025-07-12', '2025-07-14', true, 'full', 'post-festival', now(), now());

INSERT INTO public.stages (id, name, slug, festival_edition_id, created_at, updated_at) VALUES
  ('21111111-1111-1111-1111-11111111111a', 'Main Stage', 'main-stage', 'e2222222-2222-2222-2222-222222222222', now(), now());

-- Four distinct sets, one per rating.spec.ts scenario, so parallel/serial
-- tests never race over the same set_ratings row (mirrors voting.spec.ts).
INSERT INTO public.sets (id, name, slug, festival_edition_id, stage_id, time_start, time_end, description, created_by, created_at, updated_at) VALUES
  ('21111111-1111-1111-1111-111111111111', 'Maya Jane Coles', 'maya-jane-coles-set', 'e2222222-2222-2222-2222-222222222222', '21111111-1111-1111-1111-11111111111a', '2025-07-12 22:00:00+00', '2025-07-12 23:30:00+00', 'British DJ and producer known for her deep house and techno sets', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('22222222-2222-2222-2222-222222222223', 'Ben Böhmer', 'ben-bohmer-set', 'e2222222-2222-2222-2222-222222222222', '21111111-1111-1111-1111-11111111111a', '2025-07-12 20:00:00+00', '2025-07-12 21:30:00+00', 'German melodic house and techno producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('23333333-3333-3333-3333-333333333333', 'Kiara Scuro', 'kiara-scuro-set', 'e2222222-2222-2222-2222-222222222222', '21111111-1111-1111-1111-11111111111a', '2025-07-12 23:30:00+00', '2025-07-13 01:00:00+00', 'Rising star in dark techno', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('24444444-4444-4444-4444-444444444444', 'Nils Frahm', 'nils-frahm-set', 'e2222222-2222-2222-2222-222222222222', '21111111-1111-1111-1111-11111111111a', '2025-07-12 18:00:00+00', '2025-07-12 19:30:00+00', 'Ambient electronic composer and pianist', '11111111-1111-1111-1111-111111111111', now(), now());

INSERT INTO public.set_artists (set_id, artist_id, role, created_at) VALUES
  ('21111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'performer', now()),
  ('22222222-2222-2222-2222-222222222223', 'a2222222-2222-2222-2222-222222222222', 'performer', now()),
  ('23333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 'performer', now()),
  ('24444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', 'performer', now());

-- Insert sets (one for each artist, using their name and schedule)
INSERT INTO public.sets (id, name, slug, festival_edition_id, stage_id, time_start, time_end, description, created_by, created_at, updated_at) VALUES 
  -- Friday July 12, 2025
  ('11111111-1111-1111-1111-111111111111', 'Maya Jane Coles', 'maya-jane-coles-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-12 22:00:00+00', '2025-07-12 23:30:00+00', 'British DJ and producer known for her deep house and techno sets', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('22222222-2222-2222-2222-222222222222', 'Ben Böhmer', 'ben-bohmer-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-12 20:00:00+00', '2025-07-12 21:30:00+00', 'German melodic house and techno producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('33333333-3333-3333-3333-333333333333', 'Kiara Scuro', 'kiara-scuro-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-12 23:30:00+00', '2025-07-13 01:00:00+00', 'Rising star in dark techno', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('44444444-4444-4444-4444-444444444444', 'Nils Frahm', 'nils-frahm-set', 'e1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-33333333333c', '2025-07-12 18:00:00+00', '2025-07-12 19:30:00+00', 'Ambient electronic composer and pianist', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('55555555-5555-5555-5555-555555555555', 'Charlotte de Witte', 'charlotte-de-witte-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-13 01:00:00+00', '2025-07-13 02:30:00+00', 'Belgian techno DJ and producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('77777777-7777-7777-7777-777777777777', 'Four Tet', 'four-tet-set', 'e1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-33333333333c', '2025-07-12 19:30:00+00', '2025-07-12 21:00:00+00', 'British electronic music producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('88888888-8888-8888-8888-888888888888', 'Moderat', 'moderat-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-12 16:00:00+00', '2025-07-12 17:30:00+00', 'German electronic music group', '11111111-1111-1111-1111-111111111111', now(), now()),
  
  -- Saturday July 13, 2025
  ('66666666-6666-6666-6666-666666666666', 'Stephan Bodzin', 'stephan-bodzin-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-13 21:00:00+00', '2025-07-13 22:30:00+00', 'German techno producer and live performer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('99999999-9999-9999-9999-999999999999', 'Lane 8', 'lane-8-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-13 19:00:00+00', '2025-07-13 20:30:00+00', 'American deep house and progressive house producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Netsky', 'netsky-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-13 22:30:00+00', '2025-07-14 00:00:00+00', 'Belgian drum and bass producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bonobo', 'bonobo-set', 'e1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-33333333333c', '2025-07-13 17:00:00+00', '2025-07-13 18:30:00+00', 'British downtempo and electronic artist', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Amelie Lens', 'amelie-lens-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-14 00:00:00+00', '2025-07-14 01:30:00+00', 'Belgian techno DJ', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Disclosure', 'disclosure-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-13 23:00:00+00', '2025-07-14 00:30:00+00', 'British electronic music duo', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Shpongle', 'shpongle-set', 'e1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-33333333333c', '2025-07-13 20:30:00+00', '2025-07-13 22:00:00+00', 'British psychedelic electronic duo', '11111111-1111-1111-1111-111111111111', now(), now()),
  
  -- Sunday July 14, 2025  
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Maceo Plex', 'maceo-plex-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-14 20:00:00+00', '2025-07-14 21:30:00+00', 'Cuban-American techno and house producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('aaaaaaab-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Paul Kalkbrenner', 'paul-kalkbrenner-set', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-14 22:00:00+00', '2025-07-14 23:30:00+00', 'German techno producer and live act', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('aaaaaaac-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ott', 'ott-set', 'e1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-33333333333c', '2025-07-14 16:00:00+00', '2025-07-14 17:30:00+00', 'British dub and psychedelic producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('aaaaaaad-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Hybrid Minds', 'hybrid-minds-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-14 19:00:00+00', '2025-07-14 20:30:00+00', 'British liquid drum and bass duo', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('aaaaaaae-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Tourist', 'tourist-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-14 17:30:00+00', '2025-07-14 18:30:00+00', 'British electronic music producer', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('aaaaaaaf-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Floating Points', 'floating-points-set', 'e1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-22222222222b', '2025-07-14 21:30:00+00', '2025-07-14 23:00:00+00', 'British electronic musician and neuroscientist', '11111111-1111-1111-1111-111111111111', now(), now());

-- Link each artist to their corresponding set
INSERT INTO public.set_artists (set_id, artist_id, role, created_at) VALUES 
  ('11111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'performer', now()),
  ('22222222-2222-2222-2222-222222222222', 'a2222222-2222-2222-2222-222222222222', 'performer', now()),
  ('33333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 'performer', now()),
  ('44444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', 'performer', now()),
  ('55555555-5555-5555-5555-555555555555', 'a5555555-5555-5555-5555-555555555555', 'performer', now()),
  ('66666666-6666-6666-6666-666666666666', 'a6666666-6666-6666-6666-666666666666', 'performer', now()),
  ('99999999-9999-9999-9999-999999999999', 'a7777777-7777-7777-7777-777777777777', 'performer', now()),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a8888888-8888-8888-8888-888888888888', 'performer', now()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'a9999999-9999-9999-9999-999999999999', 'performer', now()),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'aaaaaaa2-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('aaaaaaab-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaa3-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('aaaaaaac-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaa4-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('aaaaaaad-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('aaaaaaae-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaa6-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('77777777-7777-7777-7777-777777777777', 'aaaaaaa7-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('88888888-8888-8888-8888-888888888888', 'aaaaaaa8-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'aaaaaaa9-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaab-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now()),
  ('aaaaaaaf-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaccc-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'performer', now());

-- Artist-less non-music fixtures (tests/e2e/nonmusic-sets.spec.ts):
-- a typed workshop with an external link, and an untyped legacy set —
-- both have zero set_artists rows on purpose.
INSERT INTO public.sets (id, name, slug, festival_edition_id, stage_id, time_start, time_end, description, set_type, external_url, created_by, created_at, updated_at) VALUES
  ('31111111-1111-1111-1111-111111111111', 'Morning Yoga Workshop', 'morning-yoga-workshop', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-13 09:00:00+00', '2025-07-13 10:30:00+00', 'Start the day with a gentle vinyasa flow. All levels welcome.', 'workshop', 'https://example.com/yoga-signup', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('32222222-2222-2222-2222-222222222222', 'Mystery Closing Ritual', 'mystery-closing-ritual', 'e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-11111111111a', '2025-07-14 02:30:00+00', '2025-07-14 03:30:00+00', 'A surprise ceremony to close the festival.', NULL, NULL, '11111111-1111-1111-1111-111111111111', now(), now());

-- Insert sample artist notes
INSERT INTO public.artist_notes (user_id, artist_id, note_content, created_at) VALUES 
  ('11111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Absolutely incredible live performer! Her set at Fabric was life-changing.', now()),
  ('11111111-1111-1111-1111-111111111111', 'a7777777-7777-7777-7777-777777777777', 'Perfect for sunset vibes. His melodic progressions are unmatched.', now()),
  ('11111111-1111-1111-1111-111111111111', 'a5555555-5555-5555-5555-555555555555', 'Raw, powerful techno. Always brings the energy!', now()),
  ('11111111-1111-1111-1111-111111111111', 'a6666666-6666-6666-6666-666666666666', 'His live setup is incredible. Real instruments mixed with electronic production.', now()),
  ('11111111-1111-1111-1111-111111111111', 'a4444444-4444-4444-4444-444444444444', 'Perfect for late night ambient sessions. Very meditative.', now()),
  ('11111111-1111-1111-1111-111111111111', 'a8888888-8888-8888-8888-888888888888', 'Belgian bass master! His liquid DnB sets are smooth as silk.', now()),
  ('11111111-1111-1111-1111-111111111111', 'a2222222-2222-2222-2222-222222222222', 'Melodic house perfection. Every track tells a story.', now()),
  ('11111111-1111-1111-1111-111111111111', 'a9999999-9999-9999-9999-999999999999', 'Simon is a genius. His live band setup brings electronic music to life.', now()),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Best liquid DnB in the scene right now. Their Hospital Records releases are gold.', now()),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaa9-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'UK garage meets house perfection. Brothers know how to move a crowd!', now());

-- Dedicated fixtures for schedule reveal level e2e tests (tests/e2e/schedule-reveal-levels.spec.ts).
-- One festival with four editions, one per schedule_reveal_level, so parallel
-- test workers never need to mutate a shared row - each edition is read-only.
INSERT INTO public.festivals (id, name, slug, description, published, created_at, updated_at) VALUES
  ('c1000000-0000-0000-0000-000000000001', '[TEST] Reveal Test Festival', 'reveal-test', 'Fixture festival for schedule reveal level e2e tests', true, now(), now());

INSERT INTO public.festival_editions (id, festival_id, year, slug, name, description, location, start_date, end_date, published, schedule_reveal_level, created_at, updated_at) VALUES
  ('c2000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 2099, 'draft', 'Reveal Test - Draft', 'Draft reveal level fixture', 'Nowhere', '2099-07-01', '2099-07-03', true, 'draft', now(), now()),
  ('c2000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 2099, 'days', 'Reveal Test - Days', 'Days reveal level fixture', 'Nowhere', '2099-07-01', '2099-07-03', true, 'days', now(), now()),
  ('c2000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 2099, 'stages', 'Reveal Test - Stages', 'Stages reveal level fixture', 'Nowhere', '2099-07-01', '2099-07-03', true, 'stages', now(), now()),
  ('c2000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 2099, 'full', 'Reveal Test - Full', 'Full reveal level fixture', 'Nowhere', '2099-07-01', '2099-07-03', true, 'full', now(), now());

-- Wipe any previously-seeded fixture stages/sets for this festival's
-- editions first, so this block is safe to re-run even after an older
-- version of these fixtures (different ids/slugs) already ran once.
-- Deletes sets before stages (sets.stage_id has no ON DELETE CASCADE);
-- set_artists and votes cascade automatically off sets.
DELETE FROM public.sets WHERE festival_edition_id IN (
  'c2000000-0000-0000-0000-000000000001',
  'c2000000-0000-0000-0000-000000000002',
  'c2000000-0000-0000-0000-000000000003',
  'c2000000-0000-0000-0000-000000000004'
);
DELETE FROM public.stages WHERE festival_edition_id IN (
  'c2000000-0000-0000-0000-000000000001',
  'c2000000-0000-0000-0000-000000000002',
  'c2000000-0000-0000-0000-000000000003',
  'c2000000-0000-0000-0000-000000000004'
);

-- Fixture artists shared by the days/stages sets below, plus the
-- pre-existing "full" edition's set (its artist is the first row).
INSERT INTO public.artists (id, name, slug, added_by, created_at, updated_at) VALUES
  ('c5000000-0000-0000-0000-000000000001', 'Fixture Artist', 'fixture-artist-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000002', 'Nova Circuit', 'nova-circuit-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000003', 'Echo Bloom', 'echo-bloom-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000004', 'Velvet Static', 'velvet-static-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000005', 'Glass Horizon', 'glass-horizon-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000006', 'Solar Undertow', 'solar-undertow-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000007', 'Midnight Choir', 'midnight-choir-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000008', 'Paper Moon Collective', 'paper-moon-collective-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000009', 'Amber Frequency', 'amber-frequency-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-00000000000a', 'Wire & Wax', 'wire-wax-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-00000000000b', 'Hollow Pines', 'hollow-pines-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-00000000000c', 'Neon Marrow', 'neon-marrow-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-00000000000d', 'Salt Cathedral', 'salt-cathedral-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-00000000000e', 'Quiet Machine', 'quiet-machine-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-00000000000f', 'Firelight District', 'firelight-district-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000010', 'Copper Bloom', 'copper-bloom-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000011', 'Drift King', 'drift-king-fixture', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c5000000-0000-0000-0000-000000000012', 'Violet Static', 'violet-static-fixture', '11111111-1111-1111-1111-111111111111', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.stages (id, name, slug, festival_edition_id, created_at, updated_at) VALUES
  ('c3000000-0000-0000-0000-000000000064', 'Fixture Stage', 'fixture-stage', 'c2000000-0000-0000-0000-000000000002', now(), now()),
  ('c3000000-0000-0000-0000-000000000065', 'Forest Stage', 'forest-stage', 'c2000000-0000-0000-0000-000000000002', now(), now()),
  ('c3000000-0000-0000-0000-000000000066', 'Lake Stage', 'lake-stage', 'c2000000-0000-0000-0000-000000000002', now(), now()),
  ('c3000000-0000-0000-0000-0000000000c8', 'Fixture Stage', 'fixture-stage', 'c2000000-0000-0000-0000-000000000003', now(), now()),
  ('c3000000-0000-0000-0000-0000000000c9', 'Forest Stage', 'forest-stage', 'c2000000-0000-0000-0000-000000000003', now(), now()),
  ('c3000000-0000-0000-0000-0000000000ca', 'Lake Stage', 'lake-stage', 'c2000000-0000-0000-0000-000000000003', now(), now()),
  ('c3000000-0000-0000-0000-000000000004', 'Fixture Stage', 'fixture-stage', 'c2000000-0000-0000-0000-000000000004', now(), now());

-- "days" and "stages" editions each get 3 stages x 3 days x 2 sets so
-- the day-grouped lineup and stage x day grid both have plenty to show.
-- No sets for the "draft" edition: at that level the schedule tab is
-- expected to short-circuit to the not-revealed placeholder before ever
-- reading sets. Every set below is linked to an artist via set_artists
-- so it also shows up on the Sets/Vote tab, which filters out sets
-- without an artist.
INSERT INTO public.sets (id, name, slug, festival_edition_id, stage_id, time_start, time_end, description, created_by, created_at, updated_at) VALUES
  ('c4000000-0000-0000-0000-000000000001', 'Fixture Set Days', 'fixture-set-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000064', '2099-07-01 18:00:00+00', '2099-07-01 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000002', 'Nova Circuit', 'nova-circuit-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000064', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000003', 'Echo Bloom', 'echo-bloom-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000064', '2099-07-02 18:00:00+00', '2099-07-02 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000004', 'Velvet Static', 'velvet-static-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000064', '2099-07-02 20:00:00+00', '2099-07-02 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000005', 'Glass Horizon', 'glass-horizon-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000064', '2099-07-03 18:00:00+00', '2099-07-03 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000006', 'Solar Undertow', 'solar-undertow-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000064', '2099-07-03 20:00:00+00', '2099-07-03 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000007', 'Midnight Choir', 'midnight-choir-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000065', '2099-07-01 18:00:00+00', '2099-07-01 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000008', 'Paper Moon Collective', 'paper-moon-collective-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000065', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000009', 'Amber Frequency', 'amber-frequency-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000065', '2099-07-02 18:00:00+00', '2099-07-02 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000000a', 'Wire & Wax', 'wire-wax-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000065', '2099-07-02 20:00:00+00', '2099-07-02 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000000b', 'Hollow Pines', 'hollow-pines-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000065', '2099-07-03 18:00:00+00', '2099-07-03 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000000c', 'Neon Marrow', 'neon-marrow-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000065', '2099-07-03 20:00:00+00', '2099-07-03 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000000d', 'Salt Cathedral', 'salt-cathedral-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000066', '2099-07-01 18:00:00+00', '2099-07-01 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000000e', 'Quiet Machine', 'quiet-machine-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000066', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000000f', 'Firelight District', 'firelight-district-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000066', '2099-07-02 18:00:00+00', '2099-07-02 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000010', 'Copper Bloom', 'copper-bloom-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000066', '2099-07-02 20:00:00+00', '2099-07-02 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000011', 'Drift King', 'drift-king-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000066', '2099-07-03 18:00:00+00', '2099-07-03 19:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000012', 'Violet Static', 'violet-static-days', 'c2000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000066', '2099-07-03 20:00:00+00', '2099-07-03 21:00:00+00', 'Fixture set for days reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000065', 'Fixture Set Stages', 'fixture-set-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c8', '2099-07-01 18:00:00+00', '2099-07-01 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000066', 'Nova Circuit', 'nova-circuit-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c8', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000067', 'Echo Bloom', 'echo-bloom-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c8', '2099-07-02 18:00:00+00', '2099-07-02 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000068', 'Velvet Static', 'velvet-static-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c8', '2099-07-02 20:00:00+00', '2099-07-02 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000069', 'Glass Horizon', 'glass-horizon-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c8', '2099-07-03 18:00:00+00', '2099-07-03 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000006a', 'Solar Undertow', 'solar-undertow-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c8', '2099-07-03 20:00:00+00', '2099-07-03 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000006b', 'Midnight Choir', 'midnight-choir-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c9', '2099-07-01 18:00:00+00', '2099-07-01 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000006c', 'Paper Moon Collective', 'paper-moon-collective-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c9', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000006d', 'Amber Frequency', 'amber-frequency-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c9', '2099-07-02 18:00:00+00', '2099-07-02 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000006e', 'Wire & Wax', 'wire-wax-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c9', '2099-07-02 20:00:00+00', '2099-07-02 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-00000000006f', 'Hollow Pines', 'hollow-pines-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c9', '2099-07-03 18:00:00+00', '2099-07-03 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000070', 'Neon Marrow', 'neon-marrow-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000c9', '2099-07-03 20:00:00+00', '2099-07-03 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000071', 'Salt Cathedral', 'salt-cathedral-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000ca', '2099-07-01 18:00:00+00', '2099-07-01 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000072', 'Quiet Machine', 'quiet-machine-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000ca', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000073', 'Firelight District', 'firelight-district-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000ca', '2099-07-02 18:00:00+00', '2099-07-02 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000074', 'Copper Bloom', 'copper-bloom-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000ca', '2099-07-02 20:00:00+00', '2099-07-02 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000075', 'Drift King', 'drift-king-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000ca', '2099-07-03 18:00:00+00', '2099-07-03 19:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000076', 'Violet Static', 'violet-static-stages', 'c2000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-0000000000ca', '2099-07-03 20:00:00+00', '2099-07-03 21:00:00+00', 'Fixture set for stages reveal level', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('c4000000-0000-0000-0000-000000000fff', 'Fixture Set Full', 'fixture-set-full', 'c2000000-0000-0000-0000-000000000004', 'c3000000-0000-0000-0000-000000000004', '2099-07-01 20:00:00+00', '2099-07-01 21:00:00+00', 'Fixture set for full reveal level', '11111111-1111-1111-1111-111111111111', now(), now());

INSERT INTO public.set_artists (set_id, artist_id, role, created_at) VALUES
  ('c4000000-0000-0000-0000-000000000001', 'c5000000-0000-0000-0000-000000000001', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000002', 'c5000000-0000-0000-0000-000000000002', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000003', 'c5000000-0000-0000-0000-000000000003', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000004', 'c5000000-0000-0000-0000-000000000004', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000005', 'c5000000-0000-0000-0000-000000000005', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000006', 'c5000000-0000-0000-0000-000000000006', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000007', 'c5000000-0000-0000-0000-000000000007', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000008', 'c5000000-0000-0000-0000-000000000008', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000009', 'c5000000-0000-0000-0000-000000000009', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000000a', 'c5000000-0000-0000-0000-00000000000a', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000000b', 'c5000000-0000-0000-0000-00000000000b', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000000c', 'c5000000-0000-0000-0000-00000000000c', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000000d', 'c5000000-0000-0000-0000-00000000000d', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000000e', 'c5000000-0000-0000-0000-00000000000e', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000000f', 'c5000000-0000-0000-0000-00000000000f', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000010', 'c5000000-0000-0000-0000-000000000010', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000011', 'c5000000-0000-0000-0000-000000000011', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000012', 'c5000000-0000-0000-0000-000000000012', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000065', 'c5000000-0000-0000-0000-000000000001', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000066', 'c5000000-0000-0000-0000-000000000002', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000067', 'c5000000-0000-0000-0000-000000000003', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000068', 'c5000000-0000-0000-0000-000000000004', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000069', 'c5000000-0000-0000-0000-000000000005', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000006a', 'c5000000-0000-0000-0000-000000000006', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000006b', 'c5000000-0000-0000-0000-000000000007', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000006c', 'c5000000-0000-0000-0000-000000000008', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000006d', 'c5000000-0000-0000-0000-000000000009', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000006e', 'c5000000-0000-0000-0000-00000000000a', 'performer', now()),
  ('c4000000-0000-0000-0000-00000000006f', 'c5000000-0000-0000-0000-00000000000b', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000070', 'c5000000-0000-0000-0000-00000000000c', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000071', 'c5000000-0000-0000-0000-00000000000d', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000072', 'c5000000-0000-0000-0000-00000000000e', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000073', 'c5000000-0000-0000-0000-00000000000f', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000074', 'c5000000-0000-0000-0000-000000000010', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000075', 'c5000000-0000-0000-0000-000000000011', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000076', 'c5000000-0000-0000-0000-000000000012', 'performer', now()),
  ('c4000000-0000-0000-0000-000000000fff', 'c5000000-0000-0000-0000-000000000001', 'performer', now());

-- Synthetic [TEST] festivals: names prefixed "[TEST] " and slugs prefixed
-- "test-" so they're unmistakable everywhere they land, including staging
-- (sync-from-prod.sh replays this whole file against the sync target).
-- All ids use the `d9......` UUID prefix range so this section is easy to
-- grep on its own. Every statement uses ON CONFLICT DO NOTHING/DO UPDATE,
-- so it's safe to run repeatedly.

-- Three extra synthetic auth users (beyond this file's existing
-- test@example.com / 11111111-...) so group membership and collaborative
-- notes can be exercised with more than one account. Same GoTrue-required
-- auth.users + auth.identities pattern as the first seeded user.
INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data,
  is_super_admin,
  role,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new
) VALUES
  ('d9000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'test2@example.com', '$2a$10$example_hash', now(), now(), now(), '{"username": "testuser2"}', false, 'authenticated', '', '', '', ''),
  ('d9000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'test3@example.com', '$2a$10$example_hash', now(), now(), now(), '{"username": "testuser3"}', false, 'authenticated', '', '', '', ''),
  ('d9000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'test4@example.com', '$2a$10$example_hash', now(), now(), now(), '{"username": "testuser4"}', false, 'authenticated', '', '', '', '')
ON CONFLICT (id) DO NOTHING;


INSERT INTO public.profiles (id, username, email, completed_onboarding) VALUES
  ('d9000000-0000-0000-0000-000000000002', 'testuser2', 'test2@example.com', true),
  ('d9000000-0000-0000-0000-000000000003', 'testuser3', 'test3@example.com', true),
  ('d9000000-0000-0000-0000-000000000004', 'testuser4', 'test4@example.com', true)
ON CONFLICT (id) DO UPDATE SET completed_onboarding = true;

-- GoTrue's OTP sign-in requires a matching auth.identities row for existing users.
INSERT INTO auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) VALUES
  ('d9000000-0000-0000-0000-000000000002', 'd9000000-0000-0000-0000-000000000002', 'd9000000-0000-0000-0000-000000000002', jsonb_build_object('sub', 'd9000000-0000-0000-0000-000000000002', 'email', 'test2@example.com'), 'email', now(), now(), now()),
  ('d9000000-0000-0000-0000-000000000003', 'd9000000-0000-0000-0000-000000000003', 'd9000000-0000-0000-0000-000000000003', jsonb_build_object('sub', 'd9000000-0000-0000-0000-000000000003', 'email', 'test3@example.com'), 'email', now(), now(), now()),
  ('d9000000-0000-0000-0000-000000000004', 'd9000000-0000-0000-0000-000000000004', 'd9000000-0000-0000-0000-000000000004', jsonb_build_object('sub', 'd9000000-0000-0000-0000-000000000004', 'email', 'test4@example.com'), 'email', now(), now(), now())
ON CONFLICT (id) DO NOTHING;

-- 1. Multi-edition festival: Post-Festival (past), Live (spans "now" via
--    real dates, not an override) and Pre-Schedule (future, unrevealed)
--    editions on the same festival. Planning has no fixture — see
--    docs/adr/0003.
INSERT INTO public.festivals (id, name, slug, description, published, created_at, updated_at) VALUES
  ('d9100000-0000-0000-0000-000000000001', '[TEST] Multi-Phase Festival', 'test-multi-phase', 'Synthetic festival covering Post-Festival, Live and Pre-Schedule editions for QA.', true, now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  published = EXCLUDED.published,
  updated_at = now();

-- The Live edition's start/end are set far enough into the past/future that
-- it stays derived as "live" (see getFestivalPhase) for the life of this
-- fixture, without needing a phase_override.
INSERT INTO public.festival_editions (id, festival_id, year, slug, name, description, location, start_date, end_date, published, schedule_reveal_level, phase_override, created_at, updated_at) VALUES
  ('d9200000-0000-0000-0000-000000000001', 'd9100000-0000-0000-0000-000000000001', 2024, '2024', 'Post Edition', 'Past edition, pinned to Post-Festival for retrospective rating/voting QA.', 'Testland', '2024-07-12', '2024-07-14', true, 'full', 'post-festival', now(), now()),
  ('d9200000-0000-0000-0000-000000000002', 'd9100000-0000-0000-0000-000000000001', 2020, 'ongoing', 'Live Edition', 'Wide-dated edition, naturally derived as Live (not override-pinned), with sets both before and after "now".', 'Testland', '2020-01-01', '2035-12-31', true, 'full', NULL, now(), now()),
  ('d9200000-0000-0000-0000-000000000003', 'd9100000-0000-0000-0000-000000000001', 2027, '2027', 'Upcoming Edition', 'Future edition with a schedule that exists but is unrevealed (draft), for Pre-Schedule QA.', 'Testland', '2027-08-01', '2027-08-03', true, 'draft', NULL, now(), now())
ON CONFLICT (id) DO UPDATE SET
  festival_id = EXCLUDED.festival_id,
  year = EXCLUDED.year,
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  location = EXCLUDED.location,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date,
  published = EXCLUDED.published,
  schedule_reveal_level = EXCLUDED.schedule_reveal_level,
  phase_override = EXCLUDED.phase_override,
  updated_at = now();

-- Stages for the Post-Festival, Live and Pre-Schedule editions. The
-- Pre-Schedule edition gets a real stage/schedule too (below) so
-- schedule_reveal_level = 'draft' hiding it from viewers can be exercised
-- against actual data, not an empty edition.
INSERT INTO public.stages (id, name, slug, festival_edition_id, created_at, updated_at) VALUES
  ('d9300000-0000-0000-0000-000000000001', 'Test Main Stage', 'test-main-stage', 'd9200000-0000-0000-0000-000000000001', now(), now()),
  ('d9300000-0000-0000-0000-000000000002', 'Test Second Stage', 'test-second-stage', 'd9200000-0000-0000-0000-000000000001', now(), now()),
  ('d9300000-0000-0000-0000-000000000003', 'Test Ongoing Stage', 'test-ongoing-stage', 'd9200000-0000-0000-0000-000000000002', now(), now()),
  ('d9300000-0000-0000-0000-000000000004', 'Test Preview Stage', 'test-preview-stage', 'd9200000-0000-0000-0000-000000000003', now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  festival_edition_id = EXCLUDED.festival_edition_id,
  updated_at = now();

INSERT INTO public.artists (id, name, description, added_by, created_at, updated_at, slug) VALUES
  ('d9400000-0000-0000-0000-000000000001', 'Test Artist One', 'Synthetic test artist.', '11111111-1111-1111-1111-111111111111', now(), now(), 'test-artist-one'),
  ('d9400000-0000-0000-0000-000000000002', 'Test Artist Two', 'Synthetic test artist.', '11111111-1111-1111-1111-111111111111', now(), now(), 'test-artist-two'),
  ('d9400000-0000-0000-0000-000000000003', 'Test Artist Three', 'Synthetic test artist.', '11111111-1111-1111-1111-111111111111', now(), now(), 'test-artist-three'),
  ('d9400000-0000-0000-0000-000000000004', 'Test Artist Four', 'Synthetic test artist.', '11111111-1111-1111-1111-111111111111', now(), now(), 'test-artist-four')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.sets (id, name, slug, festival_edition_id, stage_id, time_start, time_end, description, created_by, created_at, updated_at) VALUES
  ('d9500000-0000-0000-0000-000000000001', 'Test Artist One', 'test-artist-one-set', 'd9200000-0000-0000-0000-000000000001', 'd9300000-0000-0000-0000-000000000001', '2024-07-12 20:00:00+00', '2024-07-12 21:30:00+00', 'Synthetic test set.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000002', 'Test Artist Two', 'test-artist-two-set', 'd9200000-0000-0000-0000-000000000001', 'd9300000-0000-0000-0000-000000000002', '2024-07-13 21:00:00+00', '2024-07-13 22:30:00+00', 'Synthetic test set.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000003', 'Test Artist Three', 'test-artist-three-set', 'd9200000-0000-0000-0000-000000000001', 'd9300000-0000-0000-0000-000000000001', '2024-07-13 20:00:00+00', '2024-07-13 21:30:00+00', 'Synthetic test set.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000004', 'Test Artist Four', 'test-artist-four-set', 'd9200000-0000-0000-0000-000000000001', 'd9300000-0000-0000-0000-000000000002', '2024-07-14 18:00:00+00', '2024-07-14 19:30:00+00', 'Synthetic test set.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000005', 'Test Artist One', 'test-artist-one-ongoing-set', 'd9200000-0000-0000-0000-000000000002', 'd9300000-0000-0000-0000-000000000003', '2021-06-01 20:00:00+00', '2021-06-01 21:30:00+00', 'Set already played on the Live-derived edition.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000006', 'Test Artist Two', 'test-artist-two-ongoing-set', 'd9200000-0000-0000-0000-000000000002', 'd9300000-0000-0000-0000-000000000003', '2030-06-01 20:00:00+00', '2030-06-01 21:30:00+00', 'Set still upcoming on the Live-derived edition.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000007', 'Test Artist Three', 'test-artist-three-preview-set', 'd9200000-0000-0000-0000-000000000003', 'd9300000-0000-0000-0000-000000000004', '2027-08-01 20:00:00+00', '2027-08-01 21:30:00+00', 'Real schedule data on the Pre-Schedule edition, hidden by schedule_reveal_level = draft.', '11111111-1111-1111-1111-111111111111', now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  festival_edition_id = EXCLUDED.festival_edition_id,
  stage_id = EXCLUDED.stage_id,
  time_start = EXCLUDED.time_start,
  time_end = EXCLUDED.time_end,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.set_artists (set_id, artist_id, role, created_at) VALUES
  ('d9500000-0000-0000-0000-000000000001', 'd9400000-0000-0000-0000-000000000001', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000002', 'd9400000-0000-0000-0000-000000000002', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000003', 'd9400000-0000-0000-0000-000000000003', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000005', 'd9400000-0000-0000-0000-000000000001', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000006', 'd9400000-0000-0000-0000-000000000002', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000007', 'd9400000-0000-0000-0000-000000000003', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000004', 'd9400000-0000-0000-0000-000000000004', 'performer', now())
ON CONFLICT (set_id, artist_id) DO NOTHING;

-- Test group for collaborative voting/notes QA, with the four synthetic
-- users (the shared 11111111 test user, plus the three added above) as members.
INSERT INTO public.groups (id, name, slug, description, created_by, created_at, updated_at) VALUES
  ('d9600000-0000-0000-0000-000000000001', '[TEST] QA Group', 'test-qa-group', 'Synthetic test group.', '11111111-1111-1111-1111-111111111111', now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.group_members (group_id, user_id, role, joined_at) VALUES
  ('d9600000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'owner', now()),
  ('d9600000-0000-0000-0000-000000000001', 'd9000000-0000-0000-0000-000000000002', 'member', now()),
  ('d9600000-0000-0000-0000-000000000001', 'd9000000-0000-0000-0000-000000000003', 'member', now()),
  ('d9600000-0000-0000-0000-000000000001', 'd9000000-0000-0000-0000-000000000004', 'member', now())
ON CONFLICT (group_id, user_id) DO NOTHING;

-- Sample votes/ratings from different members, spread across all three
-- editions: retrospective ratings on the Post edition's past sets, "must
-- go" style picks on the Live edition's sets, and early picks on the
-- Upcoming edition's not-yet-revealed sets.
INSERT INTO public.votes (user_id, set_id, vote_type, created_at, updated_at) VALUES
  ('11111111-1111-1111-1111-111111111111', 'd9500000-0000-0000-0000-000000000001', 2, now(), now()),
  ('d9000000-0000-0000-0000-000000000002', 'd9500000-0000-0000-0000-000000000001', 1, now(), now()),
  ('d9000000-0000-0000-0000-000000000003', 'd9500000-0000-0000-0000-000000000002', 2, now(), now()),
  ('d9000000-0000-0000-0000-000000000004', 'd9500000-0000-0000-0000-000000000004', -1, now(), now()),
  ('11111111-1111-1111-1111-111111111111', 'd9500000-0000-0000-0000-000000000005', 2, now(), now()),
  ('d9000000-0000-0000-0000-000000000002', 'd9500000-0000-0000-0000-000000000006', 2, now(), now()),
  ('d9000000-0000-0000-0000-000000000003', 'd9500000-0000-0000-0000-000000000006', 1, now(), now()),
  ('11111111-1111-1111-1111-111111111111', 'd9500000-0000-0000-0000-000000000007', 1, now(), now()),
  ('d9000000-0000-0000-0000-000000000004', 'd9500000-0000-0000-0000-000000000007', 2, now(), now())
ON CONFLICT (user_id, set_id) DO UPDATE SET
  vote_type = EXCLUDED.vote_type,
  updated_at = now();

-- Sample collaborative notes on the seeded test artists. artist_notes has no
-- unique constraint on (artist_id, user_id) (dropped in
-- 20250621125212_create_functions.sql to allow multiple notes per user), so
-- idempotency here is keyed on a fixed `id` instead.
INSERT INTO public.artist_notes (id, user_id, artist_id, note_content, created_at) VALUES
  ('d9700000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'd9400000-0000-0000-0000-000000000001', 'Synthetic test note.', now()),
  ('d9700000-0000-0000-0000-000000000002', 'd9000000-0000-0000-0000-000000000002', 'd9400000-0000-0000-0000-000000000001', 'Another synthetic note, from a second account.', now())
ON CONFLICT (id) DO UPDATE SET
  note_content = EXCLUDED.note_content,
  updated_at = now();

-- 2. Zero-edition festival: exists, but has no festival_editions rows at all
--    (edge case for "empty editions" list/detail-page handling).
INSERT INTO public.festivals (id, name, slug, description, published, created_at, updated_at) VALUES
  ('d9100000-0000-0000-0000-000000000002', '[TEST] Zero-Edition Festival', 'test-empty', 'Synthetic festival with zero editions, for zero-state QA.', true, now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  published = EXCLUDED.published,
  updated_at = now();

-- 3. Single-edition festival: exactly one edition, no sets (a minimal but
--    non-empty festival, distinct from both the multi-edition and
--    zero-edition cases above).
INSERT INTO public.festivals (id, name, slug, description, published, created_at, updated_at) VALUES
  ('d9100000-0000-0000-0000-000000000003', '[TEST] Single Edition Festival', 'test-single-edition', 'Synthetic festival with exactly one edition, for minimal-festival QA.', true, now(), now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  published = EXCLUDED.published,
  updated_at = now();

INSERT INTO public.festival_editions (id, festival_id, year, slug, name, description, location, start_date, end_date, published, schedule_reveal_level, phase_override, created_at, updated_at) VALUES
  ('d9200000-0000-0000-0000-000000000004', 'd9100000-0000-0000-0000-000000000003', 2025, '2025', '[TEST] Single Edition Festival 2025', 'The only edition of this synthetic festival.', 'Testland', '2025-08-01', '2025-08-02', true, 'full', 'live', now(), now())
ON CONFLICT (id) DO UPDATE SET
  festival_id = EXCLUDED.festival_id,
  year = EXCLUDED.year,
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  location = EXCLUDED.location,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date,
  published = EXCLUDED.published,
  schedule_reveal_level = EXCLUDED.schedule_reveal_level,
  phase_override = EXCLUDED.phase_override,
  updated_at = now();

-- 4. Set detail page fixtures (tests/e2e/set-detail.spec.ts): one timed set
--    whose artist has genre and streaming links, and one set with no times.
INSERT INTO public.festivals (id, name, slug, description, published, timezone, created_at, updated_at) VALUES
  ('d9100000-0000-0000-0000-000000000004', '[TEST] Set Detail Festival', 'test-set-detail', 'Synthetic festival for set detail page coverage.', true, 'UTC', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.festival_editions (id, festival_id, year, slug, name, description, location, start_date, end_date, published, schedule_reveal_level, phase_override, created_at, updated_at) VALUES
  ('d9200000-0000-0000-0000-000000000005', 'd9100000-0000-0000-0000-000000000004', 2025, '2025', '[TEST] Set Detail Festival 2025', 'Fully revealed edition for set detail page coverage.', 'Testland', '2025-08-08', '2025-08-09', true, 'full', 'live', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.stages (id, name, slug, festival_edition_id, created_at, updated_at) VALUES
  ('d9300000-0000-0000-0000-000000000005', 'Detail Stage', 'detail-stage', 'd9200000-0000-0000-0000-000000000005', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.artists (id, name, slug, description, spotify_url, soundcloud_url, added_by, created_at, updated_at) VALUES
  ('d9400000-0000-0000-0000-000000000005', '[TEST] Detail Artist', 'test-detail-artist', 'Synthetic artist with streaming links.', 'https://open.spotify.com/artist/testdetail', 'https://soundcloud.com/testdetail', '11111111-1111-1111-1111-111111111111', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.artist_music_genres (artist_id, music_genre_id) VALUES
  ('d9400000-0000-0000-0000-000000000005', (SELECT id FROM public.music_genres WHERE name = 'Techno'))
ON CONFLICT DO NOTHING;

INSERT INTO public.sets (id, name, slug, festival_edition_id, stage_id, time_start, time_end, description, created_by, created_at, updated_at) VALUES
  ('d9500000-0000-0000-0000-000000000101', '[TEST] Detail Timed Set', 'test-detail-timed-set', 'd9200000-0000-0000-0000-000000000005', 'd9300000-0000-0000-0000-000000000005', '2025-08-08 20:00:00+00', '2025-08-08 21:30:00+00', 'Synthetic timed set.', '11111111-1111-1111-1111-111111111111', now(), now()),
  ('d9500000-0000-0000-0000-000000000102', '[TEST] Detail Untimed Set', 'test-detail-untimed-set', 'd9200000-0000-0000-0000-000000000005', 'd9300000-0000-0000-0000-000000000005', NULL, NULL, 'Synthetic set with no schedule.', '11111111-1111-1111-1111-111111111111', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.set_artists (set_id, artist_id, role, created_at) VALUES
  ('d9500000-0000-0000-0000-000000000101', 'd9400000-0000-0000-0000-000000000005', 'performer', now()),
  ('d9500000-0000-0000-0000-000000000102', 'd9400000-0000-0000-0000-000000000005', 'performer', now())
ON CONFLICT DO NOTHING;
