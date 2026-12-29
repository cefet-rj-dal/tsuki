package com.example.hanafuda.domain.dto;

public record AiSimulationPlayerStatsDTO(
        String algorithm,
        long wins,
        long losses,
        long draws,
        double winRate,
        double averageScore,
        Integer bestScore
) {
}
