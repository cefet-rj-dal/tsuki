package com.example.hanafuda.domain.enums;

import java.util.Arrays;
import java.util.Locale;
import java.util.Objects;

public enum AiAlgorithmType {
    GREEDY_PLAYER("GreedyPlayer", "GREEDY"),
    DEFENSIVE_GREEDY_PLAYER("DefensiveGreedyPlayer", "DEFENSIVE_GREEDY"),
    SHIKO_GREEDY_PLAYER("ShikoGreedyPlayer", "SHIKO_GREEDY"),
    NANATAN_GREEDY_PLAYER("NanatanGreedyPlayer", "NANATAN_GREEDY"),
    SHIKO_NANATAN_GREEDY_PLAYER("ShikoNanatanGreedyPlayer", "SHIKO_NANATAN_GREEDY"),
    ADAPTIVE_GREEDY_PLAYER("AdaptiveGreedyPlayer", "ADAPTIVE_GREEDY"),
    EXPECTI_MINIMAX_PLAYER("ExpectiMinimaxPlayer", "MONTE_CARLO"),
    YAKU_EXPECTI_MINIMAX_PLAYER("YakuExpectiMinimaxPlayer", "YAKU_EXPECTI_MINIMAX"),
    MCTS_PLAYER("MCTSPlayer", "MctsPlayer"),
    IS_MCTS_PLAYER("IsMctsPlayer", "IS_MCTS"),
    // Mantido apenas para compatibilidade de leitura com partidas antigas no banco.
    RANDOM_PLAYER("RandomPlayer", "RANDOM");

    private final String persistentValue;
    private final String[] aliases;

    AiAlgorithmType(String persistentValue, String... aliases) {
        this.persistentValue = persistentValue;
        this.aliases = aliases;
    }

    public String getPersistentValue() {
        return persistentValue;
    }

    public boolean matches(String value) {
        if (value == null) {
            return false;
        }

        String normalizedValue = normalize(value);
        return normalize(name()).equals(normalizedValue)
                || normalize(persistentValue).equals(normalizedValue)
                || Arrays.stream(aliases).filter(Objects::nonNull).map(AiAlgorithmType::normalize).anyMatch(normalizedValue::equals);
    }

    public static AiAlgorithmType fromValue(String value) {
        if (value == null) {
            return null;
        }

        return Arrays.stream(values())
                .filter(type -> type.matches(value))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown AI algorithm type: " + value));
    }

    private static String normalize(String value) {
        return value.trim()
                .replaceAll("[^A-Za-z0-9]", "")
                .toUpperCase(Locale.ROOT);
    }
}
