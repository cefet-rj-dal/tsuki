package com.example.hanafuda.game.ai;

public abstract class AbstractAiMoveStrategy implements AiMoveStrategy {

    protected AiMoveDecision notImplementedYet() {
        return AiMoveDecision.noMove("Strategy registered and waiting for the external engine implementation.");
    }
}
