package com.example.hanafuda.domain.dto;

import java.time.LocalDateTime;
import java.util.List;

public record GameStateDTO(
        List<String> userHand,
        List<String> opponentHand,
        List<String> tableCards,
        List<String> drawPile,
        List<String> userCapturedCards,
        List<String> opponentCapturedCards,
        List<MoveDTO> moves,
        String currentTurn,
        String turnPhase,
        String pendingDrawnCard,
        String specialVictoryYaku,
        String gameMode,
        Boolean captureRequired,
        int turnIndex,
        int userScore,
        int opponentScore,
        String status,
        LocalDateTime startTime,
        LocalDateTime endTime
) {
}
