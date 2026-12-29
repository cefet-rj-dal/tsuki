package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.dto.AiMoveRequestDTO;
import com.example.hanafuda.domain.models.match.Match;
import com.example.hanafuda.game.GameState;

public record AiMoveContext(
        AiGameStateView gameState
) {
    public static AiMoveContext fromUserPerspective(Match match, GameState state, int turnIndex) {
        return new AiMoveContext(AiGameStateView.fromUserPerspective(state));
    }

    public static AiMoveContext fromOpponentPerspective(Match match, GameState state, int turnIndex) {
        return new AiMoveContext(AiGameStateView.fromOpponentPerspective(state));
    }

    public static AiMoveContext fromRequest(Match match, AiMoveRequestDTO request) {
        return new AiMoveContext(AiGameStateView.fromRequest(request));
    }
}
