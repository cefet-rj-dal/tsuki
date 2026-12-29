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
public class AdaptiveGreedyAiAlgorithm {

    public AiAlgorithmResult analyze(AiMoveContext context) {
        AiGameStateView view = context.gameState();
        List<AiMoveCandidate> legal = AiMovePlanner.legalMoves(view);
        if (legal.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "ADAPTIVE_GREEDY_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        List<AiCardDTO> myEarned = view.capturedCards();
        List<AiCardDTO> oppEarned = view.opponentCapturedCards();
        int myScore = AiRuleEvaluator.capturedScore(myEarned);
        int oppScore = AiRuleEvaluator.capturedScore(oppEarned);
        int drawPileSize = view.drawPileSize() == null ? 0 : view.drawPileSize();

        boolean defensiveMode = AiRuleEvaluator.isOpponentThreateningSpecial(oppEarned) || (oppScore - myScore >= 80);
        boolean endgameMode = drawPileSize <= 16;

        double wMyScore;
        double wProgress;
        double wDeny;
        String modeName;
        if (defensiveMode) {
            wMyScore = 1.0;
            wProgress = 0.55;
            wDeny = 2.0;
            modeName = "DEFENSIVO";
        } else if (endgameMode) {
            wMyScore = 2.0;
            wProgress = 0.40;
            wDeny = 0.85;
            modeName = "FINAL_DE_JOGO";
        } else {
            wMyScore = 1.0;
            wProgress = 1.25;
            wDeny = 0.65;
            modeName = "COMBOS";
        }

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
                    int myDelta = AiRuleEvaluator.capturedScore(simulated) - myScore;
                    double progressDelta = AiRuleEvaluator.yakuProgressAgainstOpponent(simulated, oppEarned) - baseProgress;
                    double deny = AiRuleEvaluator.opponentThreatValue(move.takenCard(), oppEarned, myEarned);
                    value = (myDelta * wMyScore) + (progressDelta * wProgress) + (deny * wDeny);
                    note = "Modo " + modeName + " | ganho=" + myDelta + ", prog=" + Math.round(progressDelta) + ", bloq=" + Math.round(deny);
                }
            } else {
                double risk = AiRuleEvaluator.discardRiskAgainstOpponent(move.playedCard(), myEarned, oppEarned);
                value = -risk;
                note = "Modo " + modeName + " | risco=" + Math.round(risk);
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
                "ADAPTIVE_GREEDY_PLAYER",
                "Adaptou pesos de decisao para o modo " + modeName + " conforme placar e fase do jogo.",
                Map.of("legalMoves", legal.size(), "mode", modeName, "shownMoves", steps.size()),
                steps));
    }

    private record ScoredMove(AiMoveCandidate candidate, double value, String note) {
    }
}
