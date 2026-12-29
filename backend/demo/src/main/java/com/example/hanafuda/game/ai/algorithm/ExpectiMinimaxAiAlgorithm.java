package com.example.hanafuda.game.ai.algorithm;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.game.ai.AiAlgorithmResult;
import com.example.hanafuda.game.ai.AiDecisionTrace;
import com.example.hanafuda.game.ai.AiDecisionTraceStep;
import com.example.hanafuda.game.ai.AiMoveCandidate;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMovePlanner;
import com.example.hanafuda.game.ai.AiMovePlanner.ProjectedState;

@Component
public class ExpectiMinimaxAiAlgorithm {

    private static final int DEFAULT_DEPTH = 3;
    private static final int BRANCH_LIMIT = 6;

    public AiMoveCandidate choose(AiMoveContext context) {
        AiAlgorithmResult result = analyze(context);
        return result == null ? null : result.candidate();
    }

    public AiAlgorithmResult analyze(AiMoveContext context) {
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(context.gameState());
        if (moves.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "EXPECTI_MINIMAX_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        AiMoveCandidate best = null;
        double bestScore = Double.NEGATIVE_INFINITY;
        List<EvaluatedMove> evaluatedMoves = new ArrayList<>();

        for (AiMoveCandidate move : orderedMoves(moves)) {
            double score = maximize(
                    context.gameState(),
                    move,
                    DEFAULT_DEPTH - 1);
            evaluatedMoves.add(new EvaluatedMove(move, score));
            if (score > bestScore) {
                bestScore = score;
                best = new AiMoveCandidate(move.playedCard(), move.takenCard(), (int) Math.round(score), buildReason(score, move));
            }
        }

        AiMoveCandidate selectedBest = best;
        List<AiDecisionTraceStep> steps = evaluatedMoves.stream()
                .sorted(Comparator.comparingDouble(EvaluatedMove::score).reversed())
                .limit(6)
                .map(evaluated -> AiDecisionTraceStep.fromCandidate(
                        evaluated.move().playedCard().id().equals(selectedBest.playedCard().id())
                                && sameTakenCard(evaluated.move(), selectedBest) ? "Ramo escolhido" : "Ramo avaliado",
                        evaluated.move(),
                        null,
                        round(evaluated.score()),
                        "Score esperado calculado em profundidade " + DEFAULT_DEPTH + "."))
                .toList();

        return new AiAlgorithmResult(best, AiDecisionTrace.of(
                "EXPECTI_MINIMAX_PLAYER",
                "Avaliou capturas imediatas e continuacoes esperadas com busca probabilistica limitada.",
                Map.of(
                        "depth", DEFAULT_DEPTH,
                        "branchLimit", BRANCH_LIMIT,
                        "legalMoves", moves.size()),
                steps));
    }

    private double maximize(com.example.hanafuda.game.ai.AiGameStateView view, AiMoveCandidate move, int depth) {
        ProjectedState nextState = AiMovePlanner.applyMove(view.hand(), view.tableCards(), view.capturedCards(), move);
        double immediate = move.score();

        if (depth <= 0 || nextState.hand().isEmpty()) {
            return immediate + AiMovePlanner.evaluatePosition(nextState.hand(), nextState.tableCards(), nextState.capturedCards()) * 0.5;
        }

        double chance = chanceValue(nextState, depth);
        return immediate + chance * 0.8;
    }

    private double chanceValue(ProjectedState state, int depth) {
        List<AiMoveCandidate> moves = orderedMoves(AiMovePlanner.legalMoves(state.hand(), state.tableCards(), state.capturedCards(), false, true));
        if (moves.isEmpty()) {
            return AiMovePlanner.evaluatePosition(state.hand(), state.tableCards(), state.capturedCards());
        }

        double totalWeight = 0.0;
        double weightedScore = 0.0;

        for (AiMoveCandidate move : moves) {
            double weight = Math.max(1.0, AiMovePlanner.rolloutBias(move));
            ProjectedState nextState = AiMovePlanner.applyMove(state.hand(), state.tableCards(), state.capturedCards(), move);
            double branchScore = move.score();

            if (depth > 1 && !nextState.hand().isEmpty()) {
                branchScore += 0.65 * chanceValue(nextState, depth - 1);
            } else {
                branchScore += AiMovePlanner.evaluatePosition(nextState.hand(), nextState.tableCards(), nextState.capturedCards()) * 0.45;
            }

            totalWeight += weight;
            weightedScore += weight * branchScore;
        }

        return weightedScore / totalWeight;
    }

    private List<AiMoveCandidate> orderedMoves(List<AiMoveCandidate> moves) {
        return moves.stream()
                .sorted(Comparator.comparingDouble(AiMovePlanner::candidatePriority).reversed())
                .limit(BRANCH_LIMIT)
                .toList();
    }

    private String buildReason(double score, AiMoveCandidate move) {
        String moveType = move.takenCard() == null ? "play" : "capture";
        return "Expectiminimax depth " + DEFAULT_DEPTH + " selected a " + moveType + " with heuristic score " + Math.round(score);
    }

    private boolean sameTakenCard(AiMoveCandidate left, AiMoveCandidate right) {
        if (left.takenCard() == null || right.takenCard() == null) {
            return left.takenCard() == null && right.takenCard() == null;
        }
        return left.takenCard().id().equals(right.takenCard().id());
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private record EvaluatedMove(AiMoveCandidate move, double score) {
    }
}
