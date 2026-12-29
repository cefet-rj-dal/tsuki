package com.example.hanafuda.domain.dto;

public record AiPerformanceDTO(
        String algorithmType,
        long totalMatches,
        long wins,
        long losses,
        long draws,
        double winRate,
        Double avgScoreUser,
        Double avgScoreOpponent
) {
}
