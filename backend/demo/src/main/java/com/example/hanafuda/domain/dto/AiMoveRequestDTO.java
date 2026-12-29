package com.example.hanafuda.domain.dto;

import java.util.List;

public record AiMoveRequestDTO(
        String algorithmType,
        List<AiCardDTO> hand,
        List<AiCardDTO> tableCards,
        List<AiCardDTO> capturedCards,
        List<AiCardDTO> opponentCapturedCards,
        String turnPhase,
        String gameMode,
        Boolean captureRequired,
        Integer drawPileSize,
        int turnIndex
) {
    public AiMoveRequestDTO(
            String algorithmType,
            List<AiCardDTO> hand,
            List<AiCardDTO> tableCards,
            List<AiCardDTO> capturedCards,
            String turnPhase,
            String gameMode,
            Boolean captureRequired,
            Integer drawPileSize,
            int turnIndex
    ) {
        this(algorithmType, hand, tableCards, capturedCards, List.of(), turnPhase, gameMode, captureRequired, drawPileSize, turnIndex);
    }
}
