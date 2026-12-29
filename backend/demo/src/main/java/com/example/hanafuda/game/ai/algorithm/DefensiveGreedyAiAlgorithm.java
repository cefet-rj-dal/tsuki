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
public class DefensiveGreedyAiAlgorithm {

    public AiAlgorithmResult analyze(AiMoveContext context) {
        AiGameStateView view = context.gameState();
        List<AiMoveCandidate> legal = AiMovePlanner.legalMoves(view);
        if (legal.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "DEFENSIVE_GREEDY_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        List<AiCardDTO> myEarned = view.capturedCards();
        List<AiCardDTO> oppEarned = view.opponentCapturedCards();
        int baseScore = AiRuleEvaluator.capturedScore(myEarned);
        double baseProgress = AiRuleEvaluator.yakuProgressAgainstOpponent(myEarned, oppEarned);

        List<ScoredMove> scored = new ArrayList<>(legal.size());
        for (AiMoveCandidate move : legal) {
            double value;
            String note;
            if (move.takenCard() != null) {
                List<AiCardDTO> simulated = new ArrayList<>(myEarned.size() + 2);
                simulated.addAll(myEarned);
                simulated.add(move.playedCard());
                simulated.add(move.takenCard());

                if (AiRuleEvaluator.wouldCreateImmediateVictory(simulated)) {
                    value = 10000.0;
                    note = "Vitoria especial imediata";
                } else {
                    int myDelta = AiRuleEvaluator.capturedScore(simulated) - baseScore;
                    double progressDelta = AiRuleEvaluator.yakuProgressAgainstOpponent(simulated, oppEarned) - baseProgress;
                    double denyTable = AiRuleEvaluator.opponentThreatValue(move.takenCard(), oppEarned, myEarned);
                    double denyHand = AiRuleEvaluator.opponentThreatValue(move.playedCard(), oppEarned, myEarned);
                    value = (denyTable * 2.2) + (denyHand * 0.6) + (myDelta * 1.0) + (progressDelta * 0.4);
                    note = "Bloqueio=" + Math.round(denyTable) + ", ganho=" + myDelta;
                }
            } else {
                double risk = AiRuleEvaluator.discardRiskAgainstOpponent(move.playedCard(), myEarned, oppEarned);
                value = -risk;
                note = "Risco de descarte=" + Math.round(risk);
            }
            scored.add(new ScoredMove(
                    new AiMoveCandidate(move.playedCard(), move.takenCard(), (int) Math.round(value), move.moveType()),
                    value,
                    note));
        }

        scored.sort(Comparator.comparingDouble(ScoredMove::value).reversed());
        ScoredMove best = scored.get(0);
        List<AiDecisionTraceStep> steps = scored.stream()
                .limit(6)
                .map(item -> AiDecisionTraceStep.fromCandidate(
                        item == best ? "Escolha final" : "Candidata",
                        item.candidate(),
                        item.note()))
                .toList();

        return new AiAlgorithmResult(best.candidate(), AiDecisionTrace.of(
                "DEFENSIVE_GREEDY_PLAYER",
                "Priorizou bloquear cartas de maior ameaca para o oponente e descartar com menor risco.",
                Map.of("legalMoves", legal.size(), "shownMoves", steps.size()),
                steps));
    }

    private record ScoredMove(AiMoveCandidate candidate, double value, String note) {
    }
}
