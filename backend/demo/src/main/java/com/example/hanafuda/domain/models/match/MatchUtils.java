package com.example.hanafuda.domain.models.match;

import java.time.Duration;
import java.time.LocalDateTime;

public class MatchUtils {
     // ----------- Métodos utilitários -----------

    /**
     * Retorna a duração da partida em segundos.
     */
    public Long getDurationInSeconds(LocalDateTime startTime, LocalDateTime endTime) {
        if (startTime != null && endTime != null) {
            return Duration.between(startTime, endTime).getSeconds();
        }
        return null;
    }

    /**
     * Retorna a duração formatada em "X min Y s".
     */
    public String getFormattedDuration(LocalDateTime startTime, LocalDateTime endTime) {
        if (startTime != null && endTime != null) {
            Duration duration = Duration.between(startTime, endTime);
            long minutes = duration.toMinutes();
            long seconds = duration.toSecondsPart();
            return String.format("%d min %d s", minutes, seconds);
        }
        return null;
    }
}
