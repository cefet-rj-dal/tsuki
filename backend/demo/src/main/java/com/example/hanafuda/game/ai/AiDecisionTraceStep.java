package com.example.hanafuda.game.ai;

import java.util.List;

public record AiDecisionTraceStep(
        String label,
        String moveType,
        String cardPlayed,
        String cardTaken,
        double score,
        Integer visits,
        Double value,
        String note,
        List<AiDecisionTraceStep> children
) {
    public static AiDecisionTraceStep fromCandidate(String label, AiMoveCandidate candidate, String note) {
        return fromCandidate(label, candidate, null, null, note, List.of());
    }

    public static AiDecisionTraceStep fromCandidate(String label, AiMoveCandidate candidate, Integer visits, Double value, String note) {
        return fromCandidate(label, candidate, visits, value, note, List.of());
    }

    public static AiDecisionTraceStep fromCandidate(String label, AiMoveCandidate candidate, Integer visits, Double value, String note, List<AiDecisionTraceStep> children) {
        String moveType = candidate == null || candidate.takenCard() == null ? "PLAY" : "CAPTURE";
        return new AiDecisionTraceStep(
                label,
                moveType,
                candidate == null || candidate.playedCard() == null ? null : candidate.playedCard().id(),
                candidate == null || candidate.takenCard() == null ? null : candidate.takenCard().id(),
                candidate == null ? 0 : candidate.score(),
                visits,
                value,
                note,
                children == null ? List.of() : List.copyOf(children));
    }
}
