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
public class ShikoNanatanGreedyAiAlgorithm {

    public AiAlgorithmResult analyze(AiMoveContext context) {
        AiGameStateView view = context.gameState();
        List<AiMoveCandidate> legal = AiMovePlanner.legalMoves(view);
        if (legal.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "SHIKO_NANATAN_GREEDY_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        List<AiCardDTO> myEarned = view.capturedCards();
        List<AiCardDTO> oppEarned = view.opponentCapturedCards();
        List<ScoredMove> scored = new ArrayList<>(legal.size());

        for (AiMoveCandidate move : legal) {
            double value;
            String note;
            if (move.takenCard() != null) {
                List<AiCardDTO> simulated = new ArrayList<>(myEarned.size() + 2);
                simulated.addAll(myEarned);
                simulated.add(move.playedCard());
                simulated.add(move.takenCard());

                int nextScore = AiRuleEvaluator.capturedScore(simulated);
                boolean specialWin = AiRuleEvaluator.wouldCreateImmediateVictory(simulated);
                boolean isShiko = AiRuleEvaluator.isShikoCard(move.playedCard()) || AiRuleEvaluator.isShikoCard(move.takenCard());
                boolean isNanatan = AiRuleEvaluator.isNanatanCard(move.playedCard()) || AiRuleEvaluator.isNanatanCard(move.takenCard());
                boolean familyMatch = !AiRuleEvaluator.isBogeyman(move.playedCard());

                if (specialWin) {
                    value = 10000.0;
                    note = "Vitoria especial imediata";
                } else if (isShiko) {
                    value = 5000.0 + (familyMatch ? 400.0 : 0.0) + nextScore;
                    note = familyMatch ? "Prioridade Shiko (mesma familia)" : "Prioridade Shiko (Bicho-Papao)";
                } else if (isNanatan) {
                    value = 3000.0 + (familyMatch ? 400.0 : 0.0) + nextScore;
                    note = familyMatch ? "Prioridade Nanatan (mesma familia)" : "Prioridade Nanatan (Bicho-Papao)";
                } else {
                    value = nextScore;
                    note = "Pontuacao imediata=" + nextScore;
                }
            } else {
                double risk = AiRuleEvaluator.discardRiskAgainstOpponent(move.playedCard(), myEarned, oppEarned);
                value = -1000.0 - risk;
                note = "Descarte com menor impacto=" + Math.round(risk);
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
                "SHIKO_NANATAN_GREEDY_PLAYER",
                "Priorizou cartas de Shiko, depois faixas de Nanatan e por fim maior pontuacao imediata.",
                Map.of("legalMoves", legal.size(), "shownMoves", steps.size()),
                steps));
    }

    private record ScoredMove(AiMoveCandidate candidate, double value, String note) {
    }
}
