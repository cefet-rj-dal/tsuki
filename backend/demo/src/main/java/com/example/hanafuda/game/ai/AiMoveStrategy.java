package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.enums.AiAlgorithmType;

public interface AiMoveStrategy {

    AiAlgorithmType getAlgorithmType();

    AiMoveDecision decide(AiMoveContext context);

    default String getStrategyName() {
        return getClass().getSimpleName();
    }
}
