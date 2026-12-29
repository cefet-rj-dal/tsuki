-- Seed fictitious users, scores, and matches for ranking visualization

-- Opponents (ensure they exist)
INSERT INTO opponents (algorithm_type, name) VALUES
    ('RandomPlayer', 'Bot Sakura'),
    ('GreedyPlayer', 'Bot Koi'),
    ('ExpectiMinimaxPlayer', 'Bot Crane')
ON CONFLICT (name) DO NOTHING;

-- Fake users
INSERT INTO users (user_id, email, img_name, password, role, user_name, version, auth_provider, google_id) VALUES
    ('11111111-1111-1111-1111-111111111111', 'yumi.ficticia@example.com', 'https://picsum.photos/seed/yumi/200', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi9QaaGx1G1G/1K6D0rYQZpH3Qh5N2', 'USER', 'Yumi', 0, 'LOCAL', NULL),
    ('22222222-2222-2222-2222-222222222222', 'ren.ficticio@example.com', 'https://picsum.photos/seed/ren/200', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi9QaaGx1G1G/1K6D0rYQZpH3Qh5N2', 'USER', 'Ren', 0, 'LOCAL', NULL),
    ('33333333-3333-3333-3333-333333333333', 'hana.ficticia@example.com', 'https://picsum.photos/seed/hana/200', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi9QaaGx1G1G/1K6D0rYQZpH3Qh5N2', 'USER', 'Hana', 0, 'LOCAL', NULL),
    ('44444444-4444-4444-4444-444444444444', 'kai.ficticio@example.com', 'https://picsum.photos/seed/kai/200', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi9QaaGx1G1G/1K6D0rYQZpH3Qh5N2', 'USER', 'Kai', 0, 'LOCAL', NULL),
    ('55555555-5555-5555-5555-555555555555', 'mika.ficticia@example.com', 'https://picsum.photos/seed/mika/200', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi9QaaGx1G1G/1K6D0rYQZpH3Qh5N2', 'USER', 'Mika', 0, 'LOCAL', NULL),
    ('66666666-6666-6666-6666-666666666666', 'sora.ficticio@example.com', 'https://picsum.photos/seed/sora/200', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi9QaaGx1G1G/1K6D0rYQZpH3Qh5N2', 'USER', 'Sora', 0, 'LOCAL', NULL)
ON CONFLICT (email) DO NOTHING;

-- Scores
INSERT INTO scores (score_id, score, version, user_id) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 1250, 0, '11111111-1111-1111-1111-111111111111'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 980, 0, '22222222-2222-2222-2222-222222222222'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 760, 0, '33333333-3333-3333-3333-333333333333'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', 620, 0, '44444444-4444-4444-4444-444444444444'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', 450, 0, '55555555-5555-5555-5555-555555555555'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', 300, 0, '66666666-6666-6666-6666-666666666666')
ON CONFLICT (user_id) DO NOTHING;

-- Matches (wins/losses/draws)
INSERT INTO matches (start_time, end_time, game_state, result, score_obtained, score_opponent, opponent_id, user_id) VALUES
    (NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '12 minutes', NULL, 'WIN', 120, 60, (SELECT opponent_id FROM opponents WHERE name = 'Bot Sakura'), '11111111-1111-1111-1111-111111111111'),
    (NOW() - INTERVAL '9 days',  NOW() - INTERVAL '9 days'  + INTERVAL '14 minutes', NULL, 'WIN', 140, 80, (SELECT opponent_id FROM opponents WHERE name = 'Bot Koi'),    '11111111-1111-1111-1111-111111111111'),
    (NOW() - INTERVAL '8 days',  NOW() - INTERVAL '8 days'  + INTERVAL '10 minutes', NULL, 'LOSS', 90, 110, (SELECT opponent_id FROM opponents WHERE name = 'Bot Crane'), '11111111-1111-1111-1111-111111111111'),

    (NOW() - INTERVAL '7 days',  NOW() - INTERVAL '7 days'  + INTERVAL '11 minutes', NULL, 'WIN', 110, 70, (SELECT opponent_id FROM opponents WHERE name = 'Bot Sakura'), '22222222-2222-2222-2222-222222222222'),
    (NOW() - INTERVAL '6 days',  NOW() - INTERVAL '6 days'  + INTERVAL '13 minutes', NULL, 'LOSS', 80, 120, (SELECT opponent_id FROM opponents WHERE name = 'Bot Koi'),   '22222222-2222-2222-2222-222222222222'),
    (NOW() - INTERVAL '5 days',  NOW() - INTERVAL '5 days'  + INTERVAL '9 minutes', NULL, 'DRAW', 95, 95, (SELECT opponent_id FROM opponents WHERE name = 'Bot Crane'), '22222222-2222-2222-2222-222222222222'),

    (NOW() - INTERVAL '6 days',  NOW() - INTERVAL '6 days'  + INTERVAL '12 minutes', NULL, 'WIN', 100, 60, (SELECT opponent_id FROM opponents WHERE name = 'Bot Sakura'), '33333333-3333-3333-3333-333333333333'),
    (NOW() - INTERVAL '4 days',  NOW() - INTERVAL '4 days'  + INTERVAL '15 minutes', NULL, 'LOSS', 70, 130, (SELECT opponent_id FROM opponents WHERE name = 'Bot Koi'),  '33333333-3333-3333-3333-333333333333'),

    (NOW() - INTERVAL '3 days',  NOW() - INTERVAL '3 days'  + INTERVAL '8 minutes', NULL, 'WIN', 90, 50, (SELECT opponent_id FROM opponents WHERE name = 'Bot Sakura'), '44444444-4444-4444-4444-444444444444'),
    (NOW() - INTERVAL '2 days',  NOW() - INTERVAL '2 days'  + INTERVAL '10 minutes', NULL, 'LOSS', 60, 100, (SELECT opponent_id FROM opponents WHERE name = 'Bot Crane'), '44444444-4444-4444-4444-444444444444'),

    (NOW() - INTERVAL '5 days',  NOW() - INTERVAL '5 days'  + INTERVAL '9 minutes', NULL, 'DRAW', 85, 85, (SELECT opponent_id FROM opponents WHERE name = 'Bot Koi'),   '55555555-5555-5555-5555-555555555555'),
    (NOW() - INTERVAL '1 days',  NOW() - INTERVAL '1 days'  + INTERVAL '7 minutes', NULL, 'LOSS', 55, 90, (SELECT opponent_id FROM opponents WHERE name = 'Bot Sakura'), '55555555-5555-5555-5555-555555555555'),

    (NOW() - INTERVAL '2 days',  NOW() - INTERVAL '2 days'  + INTERVAL '6 minutes', NULL, 'WIN', 70, 40, (SELECT opponent_id FROM opponents WHERE name = 'Bot Crane'), '66666666-6666-6666-6666-666666666666'),
    (NOW() - INTERVAL '1 days',  NOW() - INTERVAL '1 days'  + INTERVAL '8 minutes', NULL, 'LOSS', 50, 95, (SELECT opponent_id FROM opponents WHERE name = 'Bot Koi'),   '66666666-6666-6666-6666-666666666666');
