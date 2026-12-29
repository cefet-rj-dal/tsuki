package com.example.hanafuda.game.ai;

import com.example.hanafuda.game.Move;

public record AiMoveDecision(
        Move move,
        AiDecisionStatus status,
        String reason,
        AiDecisionTrace trace
) {
    public static AiMoveDecision success(Move move, String reason) {
        return success(move, reason, null);
    }

    public static AiMoveDecision success(Move move, String reason, AiDecisionTrace trace) {
        return new AiMoveDecision(move, AiDecisionStatus.SUCCESS, reason, trace);
    }

    public static AiMoveDecision noMove(String reason) {
        return new AiMoveDecision(null, AiDecisionStatus.NO_MOVE, reason, null);
    }

    public static AiMoveDecision error(String reason) {
        return new AiMoveDecision(null, AiDecisionStatus.ERROR, reason, null);
    }
}
