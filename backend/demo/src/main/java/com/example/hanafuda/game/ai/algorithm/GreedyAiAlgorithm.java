package com.example.hanafuda.game.ai.algorithm;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.example.hanafuda.game.ai.AiMoveCandidate;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMovePlanner;
import com.example.hanafuda.game.ai.AiAlgorithmResult;
import com.example.hanafuda.game.ai.AiDecisionTrace;
import com.example.hanafuda.game.ai.AiDecisionTraceStep;

@Component
public class GreedyAiAlgorithm {

    public AiMoveCandidate choose(AiMoveContext context) {
        AiAlgorithmResult result = analyze(context);
        return result == null ? null : result.candidate();
    }

    public AiAlgorithmResult analyze(AiMoveContext context) {
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(context.gameState());
        AiMoveCandidate best = moves.stream()
                .max(Comparator.comparingDouble(AiMovePlanner::candidatePriority)
                        .thenComparing(candidate -> candidate.takenCard() == null ? 0 : AiMovePlanner.cardValue(candidate.takenCard()), Comparator.reverseOrder())
                        .thenComparing(candidate -> AiMovePlanner.cardValue(candidate.playedCard()), Comparator.reverseOrder()))
                .orElse(null);

        if (best == null) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "GREEDY_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        List<AiDecisionTraceStep> steps = moves.stream()
                .sorted(Comparator.comparingDouble(AiMovePlanner::candidatePriority).reversed())
                .limit(6)
                .map(move -> AiDecisionTraceStep.fromCandidate(
                        move == best ? "Escolha final" : "Candidata",
                        move,
                        "Prioridade heuristica: " + Math.round(AiMovePlanner.candidatePriority(move))))
                .toList();

        return new AiAlgorithmResult(best, AiDecisionTrace.of(
                "GREEDY_PLAYER",
                "Comparou as jogadas legais e ficou com a maior prioridade heuristica imediata.",
                Map.of("legalMoves", moves.size(), "shownMoves", steps.size()),
                steps));
    }
}
