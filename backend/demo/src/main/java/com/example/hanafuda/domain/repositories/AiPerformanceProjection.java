package com.example.hanafuda.domain.repositories;

public interface AiPerformanceProjection {
    String getAlgorithmType();
    Long getTotalMatches();
    Long getWins();
    Long getLosses();
    Long getDraws();
    Double getAvgScoreUser();
    Double getAvgScoreOpponent();
}
