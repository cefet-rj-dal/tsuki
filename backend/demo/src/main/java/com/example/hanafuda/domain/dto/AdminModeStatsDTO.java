package com.example.hanafuda.domain.dto;

public record AdminModeStatsDTO(
        String mode,
        long totalMatches,
        long finishedMatches,
        long activeMatches,
        long userSideWins,
        long opponentSideWins,
        long draws,
        Double avgUserScore,
        Double avgOpponentScore,
        Double avgTotalScore,
        Double avgDurationSeconds
) {
}
