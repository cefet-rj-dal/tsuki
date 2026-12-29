ALTER TABLE opponents DROP CONSTRAINT opponents_algorithm_type_check;
ALTER TABLE opponents ADD CONSTRAINT opponents_algorithm_type_check
    CHECK (algorithm_type IN (
        'GreedyPlayer',
        'DefensiveGreedyPlayer',
        'ShikoGreedyPlayer',
        'NanatanGreedyPlayer',
        'ShikoNanatanGreedyPlayer',
        'AdaptiveGreedyPlayer',
        'ExpectiMinimaxPlayer',
        'YakuExpectiMinimaxPlayer',
        'MCTSPlayer',
        'IsMctsPlayer',
        'RandomPlayer',
        'MONTE_CARLO',
        'RANDOM',
        'GREEDY'
    ));

ALTER TABLE ai_decision_trace DROP CONSTRAINT ai_decision_trace_algorithm_type_check;
ALTER TABLE ai_decision_trace ADD CONSTRAINT ai_decision_trace_algorithm_type_check
    CHECK (algorithm_type IN (
        'GreedyPlayer',
        'DefensiveGreedyPlayer',
        'ShikoGreedyPlayer',
        'NanatanGreedyPlayer',
        'ShikoNanatanGreedyPlayer',
        'AdaptiveGreedyPlayer',
        'ExpectiMinimaxPlayer',
        'YakuExpectiMinimaxPlayer',
        'MCTSPlayer',
        'IsMctsPlayer',
        'RandomPlayer',
        'MONTE_CARLO',
        'RANDOM',
        'GREEDY'
    ));
