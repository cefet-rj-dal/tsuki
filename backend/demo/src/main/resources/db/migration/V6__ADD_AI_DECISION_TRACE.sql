CREATE TABLE ai_decision_trace (
    decision_id UUID PRIMARY KEY,
    match_id INTEGER NOT NULL,
    opponent_id INTEGER NOT NULL,
    algorithm_type VARCHAR(255) NOT NULL,
    strategy_name VARCHAR(255) NOT NULL,
    status VARCHAR(255) NOT NULL,
    reason VARCHAR(1000),
    turn_index INTEGER NOT NULL,
    decision_latency_ms BIGINT NOT NULL,
    chosen_card_played VARCHAR(255),
    chosen_card_taken VARCHAR(255),
    score_user_before INTEGER NOT NULL,
    score_opponent_before INTEGER NOT NULL,
    score_user_after INTEGER NOT NULL,
    score_opponent_after INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ai_decision_trace_match
        FOREIGN KEY (match_id) REFERENCES matches(match_id),
    CONSTRAINT fk_ai_decision_trace_opponent
        FOREIGN KEY (opponent_id) REFERENCES opponents(opponent_id),
    CONSTRAINT ai_decision_trace_algorithm_type_check
        CHECK (algorithm_type IN (
            'ExpectiMinimaxPlayer',
            'GreedyPlayer',
            'RandomPlayer',
            'MCTSPlayer',
            'MONTE_CARLO',
            'RANDOM',
            'GREEDY'
        )),
    CONSTRAINT ai_decision_trace_status_check
        CHECK (status IN ('SUCCESS', 'NO_MOVE', 'ERROR'))
);

CREATE INDEX idx_ai_decision_trace_match_created
    ON ai_decision_trace (match_id, created_at);

CREATE INDEX idx_ai_decision_trace_algorithm_created
    ON ai_decision_trace (algorithm_type, created_at);

