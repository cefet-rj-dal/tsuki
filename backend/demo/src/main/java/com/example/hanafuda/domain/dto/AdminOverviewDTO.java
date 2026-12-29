package com.example.hanafuda.domain.dto;

import java.time.LocalDateTime;

public record AdminOverviewDTO(
        long totalMatches,
        long finishedMatches,
        long activeMatches,
        Double avgScoreUser,
        Double avgScoreOpponent,
        Double avgDurationSeconds,
        LocalDateTime lastMatchStartTime
) {
}
