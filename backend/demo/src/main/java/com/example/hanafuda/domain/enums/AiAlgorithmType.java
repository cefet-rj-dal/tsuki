package com.example.hanafuda.domain.enums;

import java.util.Arrays;
import java.util.Locale;
import java.util.Objects;

public enum AiAlgorithmType {
    EXPECTI_MINIMAX_PLAYER("ExpectiMinimaxPlayer", "MONTE_CARLO"),
    GREEDY_PLAYER("GreedyPlayer", "GREEDY"),
    RANDOM_PLAYER("RandomPlayer", "RANDOM"),
    MCTS_PLAYER("MCTSPlayer");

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
