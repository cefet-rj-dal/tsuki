package com.example.hanafuda.game.utils;

import java.time.Duration;

import com.example.hanafuda.domain.models.match.Match;
import com.example.hanafuda.game.GameState;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.fasterxml.jackson.databind.SerializationFeature;

public class GameStateUtils {

    private static final ObjectMapper OBJECT_MAPPER = JsonMapper.builder()
            .addModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
            .build();

    public static Long getDurationInSeconds(GameState state) {
        if (state.getStartTime() != null && state.getEndTime() != null) {
            return Duration.between(state.getStartTime(), state.getEndTime()).getSeconds();
        }
        return null;
    }

    public static String getFormattedDuration(GameState state) {
        if (state.getStartTime() != null && state.getEndTime() != null) {
            Duration duration = Duration.between(state.getStartTime(), state.getEndTime());
            long minutes = duration.toMinutes();
            long seconds = duration.toSecondsPart();
            return String.format("%d min %d s", minutes, seconds);
        }
        return null;
    }

    public static boolean isUserTurn(GameState state) {
        return isTurn(state, "USER", "PLAYER");
    }

    public static boolean isOpponentTurn(GameState state) {
        return isTurn(state, "OPPONENT", "CPU");
    }

    public static boolean isFinished(GameState state) {
        return "FINISHED".equalsIgnoreCase(state.getStatus());
    }

    public static boolean isAiVsAi(GameState state) {
        return state != null && "AI_VS_AI".equalsIgnoreCase(state.getGameMode());
    }

    public static boolean isFinishedPlayerMatch(Match match) {
        return match.getEndTime() != null && !isAiVsAi(new GameStateUtils().getGameStateObject(match));
    }

    public static String normalizeTurn(String turn) {
        if (turn == null || turn.isBlank()) {
            return "PLAYER";
        }

        if ("USER".equalsIgnoreCase(turn) || "PLAYER".equalsIgnoreCase(turn)) {
            return "PLAYER";
        }

        if ("OPPONENT".equalsIgnoreCase(turn) || "CPU".equalsIgnoreCase(turn)) {
            return "CPU";
        }

        return turn.trim().toUpperCase();
    }

    public static String nextTurn(String currentTurn) {
        return "CPU".equalsIgnoreCase(normalizeTurn(currentTurn)) ? "PLAYER" : "CPU";
    }

    public static void updateGameState(GameState state, Match match) {
        try {
            if (state != null) {
                state.setCurrentTurn(normalizeTurn(state.getCurrentTurn()));
            }
            match.setGameState(OBJECT_MAPPER.writeValueAsString(state));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Falha ao serializar o estado da partida.", e);
        }
    }

    public GameState getGameStateObject(Match match) {
        try {
            if (match.getGameState() == null) {
                return null;
            }
            GameState state = OBJECT_MAPPER.readValue(match.getGameState(), GameState.class);
            if (state != null) {
                state.setCurrentTurn(normalizeTurn(state.getCurrentTurn()));
            }
            return state;
        } catch (Exception e) {
            return null;
        }
    }

    private static boolean isTurn(GameState state, String legacyTurn, String modernTurn) {
        if (state == null || state.getCurrentTurn() == null) {
            return false;
        }

        return legacyTurn.equalsIgnoreCase(state.getCurrentTurn()) || modernTurn.equalsIgnoreCase(state.getCurrentTurn());
    }
}
