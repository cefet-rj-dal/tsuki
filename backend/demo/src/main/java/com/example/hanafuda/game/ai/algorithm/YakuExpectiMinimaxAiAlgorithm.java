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
import com.example.hanafuda.game.ai.AiGameStateView;
import com.example.hanafuda.game.ai.AiMoveCandidate;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMovePlanner;
import com.example.hanafuda.game.ai.AiRuleEvaluator;

@Component
public class YakuExpectiMinimaxAiAlgorithm {

    private static final int DEFAULT_DEPTH = 3;
    private static final int BRANCH_LIMIT = 6;

    public AiAlgorithmResult analyze(AiMoveContext context) {
        AiGameStateView view = context.gameState();
        List<AiCardDTO> hand = view.hand();
        List<AiCardDTO> table = view.tableCards();
        List<AiCardDTO> captured = view.capturedCards();
        List<AiCardDTO> oppCaptured = view.opponentCapturedCards();

        List<ScoredMove> rootMoves = orderedMoves(legalMoves(hand, table, captured, oppCaptured));
        if (rootMoves.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "YAKU_EXPECTI_MINIMAX_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        ScoredMove bestMove = null;
        double bestValue = Double.NEGATIVE_INFINITY;
        List<AiDecisionTraceStep> steps = new ArrayList<>();

        for (ScoredMove move : rootMoves) {
            double value = maximize(hand, table, captured, oppCaptured, move, DEFAULT_DEPTH - 1);
            if (value > bestValue) {
                bestValue = value;
                bestMove = move;
            }
            steps.add(AiDecisionTraceStep.fromCandidate(
                    "Ramo Yaku-Expecti",
                    move.candidate(),
                    "Valor esperado=" + Math.round(value)));
        }

        return new AiAlgorithmResult(bestMove.candidate(), AiDecisionTrace.of(
                "YAKU_EXPECTI_MINIMAX_PLAYER",
                "Avaliou arvore Expecti-Minimax com heuristica de progresso de yakus e bloqueio.",
                Map.of("depth", DEFAULT_DEPTH, "branches", rootMoves.size()),
                steps));
    }

    private double maximize(List<AiCardDTO> hand, List<AiCardDTO> table, List<AiCardDTO> captured,
                            List<AiCardDTO> oppCaptured, ScoredMove move, int depth) {
        AiMovePlanner.ProjectedState next = AiMovePlanner.applyMove(hand, table, captured, move.candidate());
        if (AiRuleEvaluator.wouldCreateImmediateVictory(next.capturedCards())) {
            return 5000.0;
        }
        double immediate = move.score();
        if (depth <= 0 || next.hand().isEmpty()) {
            return immediate + evaluatePosition(next.capturedCards(), oppCaptured) * 0.5;
        }
        return immediate + chanceValue(next, oppCaptured, depth) * 0.8;
    }

    private double chanceValue(AiMovePlanner.ProjectedState state, List<AiCardDTO> oppCaptured, int depth) {
        List<ScoredMove> moves = orderedMoves(legalMoves(state.hand(), state.tableCards(), state.capturedCards(), oppCaptured));
        if (moves.isEmpty()) {
            return evaluatePosition(state.capturedCards(), oppCaptured);
        }

        double totalWeight = 0.0;
        double weightedScore = 0.0;
        for (ScoredMove move : moves) {
            double weight = Math.max(1.0, move.priority() + 50.0);
            AiMovePlanner.ProjectedState next = AiMovePlanner.applyMove(state.hand(), state.tableCards(), state.capturedCards(), move.candidate());
            double branchScore = move.score();
            if (depth > 1 && !next.hand().isEmpty()) {
                branchScore += 0.65 * chanceValue(next, oppCaptured, depth - 1);
            } else {
                branchScore += evaluatePosition(next.capturedCards(), oppCaptured) * 0.45;
            }
            totalWeight += weight;
            weightedScore += weight * branchScore;
        }
        return totalWeight > 0.0 ? weightedScore / totalWeight : 0.0;
    }

    private double evaluatePosition(List<AiCardDTO> captured, List<AiCardDTO> oppCaptured) {
        return AiRuleEvaluator.capturedScore(captured)
                + AiRuleEvaluator.yakuProgressAgainstOpponent(captured, oppCaptured);
    }

    private List<ScoredMove> legalMoves(List<AiCardDTO> hand, List<AiCardDTO> table,
                                        List<AiCardDTO> captured, List<AiCardDTO> oppCaptured) {
        List<ScoredMove> captures = new ArrayList<>();
        int baseScore = AiRuleEvaluator.capturedScore(captured);
        double baseProgress = AiRuleEvaluator.yakuProgressAgainstOpponent(captured, oppCaptured);

        for (AiCardDTO hc : hand) {
            for (AiCardDTO tc : table) {
                if (!AiRuleEvaluator.canMatchFromHand(hc, tc)) {
                    continue;
                }
                List<AiCardDTO> nextEarned = new ArrayList<>(captured.size() + 2);
                nextEarned.addAll(captured);
                nextEarned.add(hc);
                nextEarned.add(tc);

                int deltaScore = AiRuleEvaluator.capturedScore(nextEarned) - baseScore;
                double deltaProgress = AiRuleEvaluator.yakuProgressAgainstOpponent(nextEarned, oppCaptured) - baseProgress;
                double deny = AiRuleEvaluator.opponentThreatValue(tc, oppCaptured, captured) * 0.35;
                double moveScore = deltaScore + deltaProgress * 0.9 + deny;
                if (AiRuleEvaluator.wouldCreateImmediateVictory(nextEarned)) {
                    moveScore += 5000.0;
                }
                double priority = moveScore + AiRuleEvaluator.cardValue(hc) + AiRuleEvaluator.cardValue(tc);
                captures.add(new ScoredMove(
                        new AiMoveCandidate(hc, tc, (int) Math.round(moveScore), "CAPTURE"),
                        moveScore,
                        priority));
            }
        }

        if (!captures.isEmpty()) {
            return captures;
        }

        List<ScoredMove> discards = new ArrayList<>();
        for (AiCardDTO hc : hand) {
            double risk = AiRuleEvaluator.discardRiskAgainstOpponent(hc, captured, oppCaptured);
            discards.add(new ScoredMove(
                    new AiMoveCandidate(hc, null, (int) Math.round(-risk), "DISCARD"),
                    -risk,
                    -risk));
        }
        return discards;
    }

    private List<ScoredMove> orderedMoves(List<ScoredMove> moves) {
        moves.sort(Comparator.comparingDouble(ScoredMove::priority).reversed());
        if (moves.size() > BRANCH_LIMIT) {
            return new ArrayList<>(moves.subList(0, BRANCH_LIMIT));
        }
        return moves;
    }

    private record ScoredMove(AiMoveCandidate candidate, double score, double priority) {
    }
}
