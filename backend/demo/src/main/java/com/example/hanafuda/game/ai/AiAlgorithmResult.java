package com.example.hanafuda.game.ai;

public record AiAlgorithmResult(
        AiMoveCandidate candidate,
        AiDecisionTrace trace
) {
}
