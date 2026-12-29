package com.example.hanafuda.domain.dto;

import java.util.List;

import com.example.hanafuda.domain.enums.AiAlgorithmType;

public record AiGameStateDTO(
        Integer matchId,
        Integer opponentId,
        String opponentName,
        AiAlgorithmType algorithmType,
        String currentTurn,
        int turnIndex,
        List<AiCardDTO> hand,
        List<AiCardDTO> tableCards,
        List<AiCardDTO> capturedCards,
        String turnPhase,
        String gameMode,
        Boolean captureRequired,
        Integer drawPileSize
) {
}
