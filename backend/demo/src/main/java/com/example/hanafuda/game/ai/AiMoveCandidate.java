package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.game.Move;

public record AiMoveCandidate(
        AiCardDTO playedCard,
        AiCardDTO takenCard,
        int score,
        String reason
) {
    public Move toMove() {
        return Move.builder()
                .player("CPU")
                .cardPlayed(playedCard == null ? null : playedCard.id())
                .cardTaken(takenCard == null ? null : takenCard.id())
                .scoreAfterMove(score)
                .build();
    }
}
