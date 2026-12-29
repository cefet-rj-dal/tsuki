package com.example.hanafuda.domain.dto;

public record AdminAiInsightDTO(
        String mode,
        String algorithmType,
        String opponentName,
        long totalMatches,
        long opponentWins,
        long userSideWins,
        long draws,
        double opponentWinRate,
        Double avgUserScore,
        Double avgOpponentScore,
        Double avgScoreDiff,
        Integer bestOpponentScore
) {
}
