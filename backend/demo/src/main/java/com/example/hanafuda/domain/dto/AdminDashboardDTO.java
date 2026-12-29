package com.example.hanafuda.domain.dto;

import java.util.List;

public record AdminDashboardDTO(
        AdminOverviewDTO overview,
        List<AdminModeStatsDTO> modeStats,
        List<AdminAiInsightDTO> aiInsights,
        List<MatchResponseDTO> recentMatches
) {
}
