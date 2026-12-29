package com.example.hanafuda.services;

import java.time.LocalDateTime;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import com.example.hanafuda.domain.dto.AdminAiInsightDTO;
import com.example.hanafuda.domain.dto.AdminDashboardDTO;
import com.example.hanafuda.domain.dto.AdminModeStatsDTO;
import com.example.hanafuda.domain.dto.AdminOverviewDTO;
import com.example.hanafuda.domain.dto.AiPerformanceDTO;
import com.example.hanafuda.domain.dto.MatchResponseDTO;
import com.example.hanafuda.domain.enums.MatchResult;
import com.example.hanafuda.domain.models.match.Match;
import com.example.hanafuda.domain.repositories.AiPerformanceProjection;
import com.example.hanafuda.domain.repositories.MatchRepository;
import com.example.hanafuda.game.GameState;
import com.example.hanafuda.game.utils.GameStateUtils;
import com.example.hanafuda.services.utils.MatchMapper;

@Service
public class AdminAnalyticsService {

    private final MatchRepository matchRepository;

    public AdminAnalyticsService(MatchRepository matchRepository) {
        this.matchRepository = matchRepository;
    }

    public AdminOverviewDTO getOverview() {
        long totalMatches = matchRepository.count();
        long finishedMatches = matchRepository.countByEndTimeIsNotNull();
        long activeMatches = matchRepository.countByEndTimeIsNull();
        Double avgScoreUser = matchRepository.avgScoreObtained();
        Double avgScoreOpponent = matchRepository.avgScoreOpponent();
        Double avgDurationSeconds = matchRepository.avgDurationSeconds();
        LocalDateTime lastMatchStartTime = matchRepository.findAllByOrderByStartTimeDesc(PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .map(Match::getStartTime)
                .orElse(null);

        return new AdminOverviewDTO(
                totalMatches,
                finishedMatches,
                activeMatches,
                avgScoreUser,
                avgScoreOpponent,
                avgDurationSeconds,
                lastMatchStartTime
        );
    }

    public List<AiPerformanceDTO> getAiPerformance() {
        return matchRepository.getAiPerformance()
                .stream()
                .map(this::toAiPerformanceDTO)
                .toList();
    }

    public List<MatchResponseDTO> getRecentMatches(int limit) {
        int safeLimit = Math.max(1, Math.min(100, limit));
        var page = matchRepository.findAllByOrderByStartTimeDesc(PageRequest.of(0, safeLimit));
        return MatchMapper.toDTOList(page.getContent());
    }

    public AdminDashboardDTO getDashboard(int limit) {
        return new AdminDashboardDTO(
                getOverview(),
                getModeStats(),
                getAiInsights(),
                getRecentMatches(limit)
        );
    }

    private List<AdminModeStatsDTO> getModeStats() {
        List<Match> matches = matchRepository.findAll();
        Map<String, List<Match>> byMode = matches.stream()
                .collect(Collectors.groupingBy(this::resolveMode));

        List<AdminModeStatsDTO> stats = new ArrayList<>();
        stats.add(toModeStats("PLAYER_VS_AI", byMode.getOrDefault("PLAYER_VS_AI", List.of())));
        stats.add(toModeStats("AI_VS_AI", byMode.getOrDefault("AI_VS_AI", List.of())));
        return stats;
    }

    private List<AdminAiInsightDTO> getAiInsights() {
        return matchRepository.findByEndTimeIsNotNull()
                .stream()
                .collect(Collectors.groupingBy(match -> resolveMode(match) + "|" + safeAlgorithm(match) + "|" + safeOpponentName(match)))
                .entrySet()
                .stream()
                .map(entry -> toAiInsight(entry.getKey(), entry.getValue()))
                .sorted(Comparator
                        .comparingDouble(AdminAiInsightDTO::opponentWinRate).reversed()
                        .thenComparing(AdminAiInsightDTO::totalMatches, Comparator.reverseOrder())
                        .thenComparing(AdminAiInsightDTO::avgOpponentScore, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    private AiPerformanceDTO toAiPerformanceDTO(AiPerformanceProjection p) {
        long total = p.getTotalMatches() == null ? 0 : p.getTotalMatches();
        long wins = p.getWins() == null ? 0 : p.getWins();
        long losses = p.getLosses() == null ? 0 : p.getLosses();
        long draws = p.getDraws() == null ? 0 : p.getDraws();
        double winRate = total == 0 ? 0.0 : (double) wins / (double) total;

        return new AiPerformanceDTO(
                p.getAlgorithmType(),
                total,
                wins,
                losses,
                draws,
                winRate,
                p.getAvgScoreUser(),
                p.getAvgScoreOpponent()
        );
    }

    private AdminModeStatsDTO toModeStats(String mode, List<Match> matches) {
        long total = matches.size();
        List<Match> finished = matches.stream()
                .filter(match -> match.getEndTime() != null)
                .toList();
        long userSideWins = finished.stream().filter(match -> match.getResult() == MatchResult.WIN).count();
        long opponentSideWins = finished.stream().filter(match -> match.getResult() == MatchResult.LOSS).count();
        long draws = finished.stream().filter(match -> match.getResult() == MatchResult.DRAW).count();

        return new AdminModeStatsDTO(
                mode,
                total,
                finished.size(),
                total - finished.size(),
                userSideWins,
                opponentSideWins,
                draws,
                average(finished.stream().map(Match::getScoreObtained).filter(Objects::nonNull).map(Number::doubleValue).toList()),
                average(finished.stream().map(Match::getScoreOpponent).filter(Objects::nonNull).map(Number::doubleValue).toList()),
                average(finished.stream()
                        .filter(match -> match.getScoreObtained() != null && match.getScoreOpponent() != null)
                        .map(match -> (double) match.getScoreObtained() + match.getScoreOpponent())
                        .toList()),
                average(finished.stream()
                        .map(this::durationSeconds)
                        .filter(Objects::nonNull)
                        .toList())
        );
    }

    private AdminAiInsightDTO toAiInsight(String key, List<Match> matches) {
        String[] parts = key.split("\\|", -1);
        String mode = parts.length > 0 ? parts[0] : "PLAYER_VS_AI";
        String algorithmType = parts.length > 1 ? parts[1] : "-";
        String opponentName = parts.length > 2 ? parts[2] : "-";
        long total = matches.size();
        long opponentWins = matches.stream().filter(match -> match.getResult() == MatchResult.LOSS).count();
        long userSideWins = matches.stream().filter(match -> match.getResult() == MatchResult.WIN).count();
        long draws = matches.stream().filter(match -> match.getResult() == MatchResult.DRAW).count();

        return new AdminAiInsightDTO(
                mode,
                algorithmType,
                opponentName,
                total,
                opponentWins,
                userSideWins,
                draws,
                total == 0 ? 0.0 : (double) opponentWins / (double) total,
                average(matches.stream().map(Match::getScoreObtained).filter(Objects::nonNull).map(Number::doubleValue).toList()),
                average(matches.stream().map(Match::getScoreOpponent).filter(Objects::nonNull).map(Number::doubleValue).toList()),
                average(matches.stream()
                        .filter(match -> match.getScoreObtained() != null && match.getScoreOpponent() != null)
                        .map(match -> (double) match.getScoreOpponent() - match.getScoreObtained())
                        .toList()),
                matches.stream().map(Match::getScoreOpponent).filter(Objects::nonNull).max(Integer::compareTo).orElse(null)
        );
    }

    private String resolveMode(Match match) {
        GameState state = new GameStateUtils().getGameStateObject(match);
        String rawMode = state == null ? null : state.getGameMode();
        if (rawMode != null && rawMode.equalsIgnoreCase("AI_VS_AI")) {
            return "AI_VS_AI";
        }
        return "PLAYER_VS_AI";
    }

    private String safeAlgorithm(Match match) {
        return match.getOpponent() == null || match.getOpponent().getAlgorithmType() == null
                ? "-"
                : match.getOpponent().getAlgorithmType().name();
    }

    private String safeOpponentName(Match match) {
        return match.getOpponent() == null ? "-" : match.getOpponent().getName();
    }

    private Double durationSeconds(Match match) {
        if (match.getStartTime() == null || match.getEndTime() == null) {
            return null;
        }
        return (double) Duration.between(match.getStartTime(), match.getEndTime()).getSeconds();
    }

    private Double average(List<Double> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        return values.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
    }
}
