package com.example.hanafuda.domain.dto;

import java.time.LocalDateTime;

import com.example.hanafuda.domain.enums.MatchResult;

public record MatchResponseDTO(
        Integer matchId,
        Integer opponentId,
        String opponentName,
        String playerName,
        Integer scoreObtained,
        Integer scoreOpponent,
        MatchResult result,
        String currentTurn,
        String turnPhase,
        String gameMode,
        int turnIndex,
        Integer drawPileSize,
        LocalDateTime startTime,
        LocalDateTime endTime
) {
}
