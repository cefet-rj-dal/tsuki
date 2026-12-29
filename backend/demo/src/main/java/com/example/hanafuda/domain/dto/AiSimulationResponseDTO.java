package com.example.hanafuda.domain.dto;

import java.util.Map;

public record AiSimulationResponseDTO(
        int totalMatches,
        int completedMatches,
        int maxTurns,
        boolean counterbalancedSeats,
        boolean balancedDeals,
        boolean persistedMatches,
        long dealSeed,
        Map<String, Long> terminationReasons,
        AiSimulationPlayerStatsDTO playerOne,
        AiSimulationPlayerStatsDTO playerTwo,
        double averageScoreDifference,
        long elapsedMillis
) {
}
