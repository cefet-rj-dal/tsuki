package com.example.hanafuda.domain.dto;

public record AiSimulationRequestDTO(
        String playerOneAlgorithm,
        String playerTwoAlgorithm,
        Integer matches,
        Integer maxTurns,
        Boolean counterbalanceSeats,
        Boolean balancedDeals,
        Boolean persistMatches,
        Long dealSeed
) {
}
