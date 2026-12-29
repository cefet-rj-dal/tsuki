-- Seed admin user and additional AI opponents/matches for admin dashboards

-- Admin user
INSERT INTO users (user_id, email, img_name, password, role, user_name, version, auth_provider, google_id) VALUES
    ('99999999-9999-9999-9999-999999999999', 'admin.hanafuda@example.com', NULL, '$2a$10$DcGPq36MWhKOIY19HIRDrOqtTry1bgDPRplpJojagqxrfeiiAE8XO', 'ADMIN', 'Admin', 0, 'LOCAL', NULL)
ON CONFLICT (email) DO NOTHING;

-- Additional opponents (ensure they exist)
INSERT INTO opponents (algorithm_type, name) VALUES
    ('ExpectiMinimaxPlayer', 'Bot Fox'),
    ('RandomPlayer', 'Bot Bamboo'),
    ('GreedyPlayer', 'Bot Lotus'),
    ('MCTSPlayer', 'Bot Moon')
ON CONFLICT (name) DO NOTHING;

-- Additional matches for analytics diversity
INSERT INTO matches (start_time, end_time, game_state, result, score_obtained, score_opponent, opponent_id, user_id) VALUES
    (NOW() - INTERVAL '12 days', NOW() - INTERVAL '12 days' + INTERVAL '11 minutes', NULL, 'WIN', 130, 70, (SELECT opponent_id FROM opponents WHERE name = 'Bot Fox'), '11111111-1111-1111-1111-111111111111'),
    (NOW() - INTERVAL '11 days', NOW() - INTERVAL '11 days' + INTERVAL '9 minutes',  NULL, 'LOSS', 75, 120, (SELECT opponent_id FROM opponents WHERE name = 'Bot Fox'), '22222222-2222-2222-2222-222222222222'),
    (NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '10 minutes', NULL, 'DRAW', 95, 95, (SELECT opponent_id FROM opponents WHERE name = 'Bot Fox'), '33333333-3333-3333-3333-333333333333'),

    (NOW() - INTERVAL '9 days',  NOW() - INTERVAL '9 days'  + INTERVAL '8 minutes',  NULL, 'WIN', 105, 60, (SELECT opponent_id FROM opponents WHERE name = 'Bot Bamboo'), '44444444-4444-4444-4444-444444444444'),
    (NOW() - INTERVAL '8 days',  NOW() - INTERVAL '8 days'  + INTERVAL '12 minutes', NULL, 'LOSS', 65, 115, (SELECT opponent_id FROM opponents WHERE name = 'Bot Bamboo'), '55555555-5555-5555-5555-555555555555'),

    (NOW() - INTERVAL '7 days',  NOW() - INTERVAL '7 days'  + INTERVAL '7 minutes',  NULL, 'WIN', 98, 55, (SELECT opponent_id FROM opponents WHERE name = 'Bot Lotus'), '66666666-6666-6666-6666-666666666666'),
    (NOW() - INTERVAL '6 days',  NOW() - INTERVAL '6 days'  + INTERVAL '9 minutes',  NULL, 'LOSS', 70, 110, (SELECT opponent_id FROM opponents WHERE name = 'Bot Lotus'), '11111111-1111-1111-1111-111111111111'),

    (NOW() - INTERVAL '5 days',  NOW() - INTERVAL '5 days'  + INTERVAL '13 minutes', NULL, 'WIN', 120, 80, (SELECT opponent_id FROM opponents WHERE name = 'Bot Moon'), '22222222-2222-2222-2222-222222222222'),
    (NOW() - INTERVAL '4 days',  NOW() - INTERVAL '4 days'  + INTERVAL '11 minutes', NULL, 'LOSS', 85, 130, (SELECT opponent_id FROM opponents WHERE name = 'Bot Moon'), '33333333-3333-3333-3333-333333333333'),
    (NOW() - INTERVAL '3 days',  NOW() - INTERVAL '3 days'  + INTERVAL '10 minutes', NULL, 'DRAW', 100, 100, (SELECT opponent_id FROM opponents WHERE name = 'Bot Moon'), '44444444-4444-4444-4444-444444444444');


