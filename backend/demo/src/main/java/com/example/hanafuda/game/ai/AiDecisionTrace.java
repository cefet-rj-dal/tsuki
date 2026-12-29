package com.example.hanafuda.game.ai;

import java.util.List;
import java.util.Map;

public record AiDecisionTrace(
        String algorithmType,
        String summary,
        Map<String, Object> metrics,
        List<AiDecisionTraceStep> steps
) {
    public static AiDecisionTrace of(String algorithmType, String summary, Map<String, Object> metrics, List<AiDecisionTraceStep> steps) {
        return new AiDecisionTrace(
                algorithmType,
                summary,
                metrics == null ? Map.of() : Map.copyOf(metrics),
                steps == null ? List.of() : List.copyOf(steps));
    }
}
