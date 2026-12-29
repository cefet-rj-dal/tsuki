package com.example.hanafuda.game.ai.algorithm;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.game.ai.AiAlgorithmResult;
import com.example.hanafuda.game.ai.AiDecisionTrace;
import com.example.hanafuda.game.ai.AiDecisionTraceStep;
import com.example.hanafuda.game.ai.AiGameStateView;
import com.example.hanafuda.game.ai.AiMoveCandidate;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiRandom;
import com.example.hanafuda.game.ai.AiRuleEvaluator;

@Component
public class IsMctsAiAlgorithm {

    private static final int ITERATIONS = 90;
    private static final int MAX_SIM_TURNS = 6;
    private static final int MINIMUM_DECK_CARDS = 8;
    private static final double UCB_C = 1.4;
    private static final double ROLLOUT_EPSILON = 0.2;

    public AiAlgorithmResult analyze(AiMoveContext context) {
        AiGameStateView view = context.gameState();
        List<AiCardDTO> myHand = view.hand();
        List<AiCardDTO> tableCards = view.tableCards();
        List<AiCardDTO> myEarned = view.capturedCards();
        List<AiCardDTO> oppEarned = view.opponentCapturedCards();

        List<AiMoveCandidate> rootMoves = generateLegalMoves(myHand, tableCards, false);
        if (rootMoves.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "IS_MCTS_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        if (rootMoves.size() == 1) {
            AiMoveCandidate only = rootMoves.get(0);
            return new AiAlgorithmResult(only, AiDecisionTrace.of(
                    "IS_MCTS_PLAYER",
                    "Unica jogada legal disponivel.",
                    Map.of("iterations", 1, "legalMoves", 1),
                    List.of(AiDecisionTraceStep.fromCandidate("Escolha unica", only, "Apenas uma jogada legal"))));
        }

        List<AiCardDTO> invisiblePool = AiRuleEvaluator.invisibleCards(myHand, myEarned, oppEarned, tableCards);
        int estimatedOppHandSize = Math.min(myHand.size(), invisiblePool.size());

        int n = rootMoves.size();
        int[] visits = new int[n];
        double[] totalScore = new double[n];

        for (int iter = 0; iter < ITERATIONS; iter++) {
            int idx = pickUcbIndex(visits, totalScore, iter + 1);
            AiMoveCandidate rootMove = rootMoves.get(idx);

            List<AiCardDTO> shuffled = new ArrayList<>(invisiblePool);
            Collections.shuffle(shuffled, AiRandom.current());

            int actualOppHand = Math.min(estimatedOppHandSize, shuffled.size());
            List<AiCardDTO> simOppHand = new ArrayList<>(shuffled.subList(0, actualOppHand));
            List<AiCardDTO> simDeck = new ArrayList<>(shuffled.subList(actualOppHand, shuffled.size()));

            List<AiCardDTO> simMyHand = new ArrayList<>(myHand);
            List<AiCardDTO> simTable = new ArrayList<>(tableCards);
            List<AiCardDTO> simMyEarned = new ArrayList<>(myEarned);
            List<AiCardDTO> simOppEarned = new ArrayList<>(oppEarned);

            applyMove(simMyHand, simTable, simMyEarned, rootMove);

            if (AiRuleEvaluator.wouldCreateImmediateVictory(simMyEarned)) {
                visits[idx]++;
                totalScore[idx] += 2000.0;
                continue;
            }

            if (!simDeck.isEmpty()) {
                AiCardDTO drawn = simDeck.remove(simDeck.size() - 1);
                simulateDeckStep(drawn, simTable, simMyEarned, simOppEarned);
            }

            boolean myTurn = false;
            for (int ply = 0; ply < MAX_SIM_TURNS; ply++) {
                if (AiRuleEvaluator.wouldCreateImmediateVictory(simMyEarned)
                        || AiRuleEvaluator.wouldCreateImmediateVictory(simOppEarned)
                        || simDeck.size() <= MINIMUM_DECK_CARDS) {
                    break;
                }
                List<AiCardDTO> activeHand = myTurn ? simMyHand : simOppHand;
                List<AiCardDTO> activeEarned = myTurn ? simMyEarned : simOppEarned;
                List<AiCardDTO> otherEarned = myTurn ? simOppEarned : simMyEarned;
                if (activeHand.isEmpty()) {
                    break;
                }

                AiMoveCandidate stepMove = chooseRolloutMove(activeHand, simTable, activeEarned, otherEarned, false);
                if (stepMove != null) {
                    applyMove(activeHand, simTable, activeEarned, stepMove);
                }
                if (AiRuleEvaluator.wouldCreateImmediateVictory(activeEarned)) {
                    break;
                }
                if (!simDeck.isEmpty()) {
                    AiCardDTO drawn = simDeck.remove(simDeck.size() - 1);
                    simulateDeckStep(drawn, simTable, activeEarned, otherEarned);
                }
                myTurn = !myTurn;
            }

            double reward = evaluateAdvantage(simMyEarned, simOppEarned);
            visits[idx]++;
            totalScore[idx] += reward;
        }

        int bestIdx = 0;
        double bestAvg = Double.NEGATIVE_INFINITY;
        for (int i = 0; i < n; i++) {
            double avg = visits[i] > 0 ? totalScore[i] / visits[i] : Double.NEGATIVE_INFINITY;
            if (avg > bestAvg) {
                bestAvg = avg;
                bestIdx = i;
            }
        }

        List<AiDecisionTraceStep> steps = new ArrayList<>();
        for (int i = 0; i < Math.min(n, 6); i++) {
            double avg = visits[i] > 0 ? totalScore[i] / visits[i] : 0.0;
            steps.add(AiDecisionTraceStep.fromCandidate(
                    i == bestIdx ? "Escolha final" : "Determinizacao",
                    rootMoves.get(i),
                    "visitas=" + visits[i] + ", media=" + Math.round(avg)));
        }

        return new AiAlgorithmResult(rootMoves.get(bestIdx), AiDecisionTrace.of(
                "IS_MCTS_PLAYER",
                "Executou " + ITERATIONS + " determinizacoes IS-MCTS sorteando mao oculta do oponente e ordem do monte.",
                Map.of("iterations", ITERATIONS, "legalMoves", n, "invisibleCards", invisiblePool.size()),
                steps));
    }

    private int pickUcbIndex(int[] visits, double[] totalScore, int totalIter) {
        for (int i = 0; i < visits.length; i++) {
            if (visits[i] == 0) {
                return i;
            }
        }
        int bestIdx = 0;
        double bestUcb = Double.NEGATIVE_INFINITY;
        double logN = Math.log(totalIter);
        for (int i = 0; i < visits.length; i++) {
            double avg = totalScore[i] / visits[i];
            double ucb = avg + UCB_C * 120.0 * Math.sqrt(logN / visits[i]);
            if (ucb > bestUcb) {
                bestUcb = ucb;
                bestIdx = i;
            }
        }
        return bestIdx;
    }

    private void simulateDeckStep(AiCardDTO drawn, List<AiCardDTO> simTable, List<AiCardDTO> activeEarned, List<AiCardDTO> otherEarned) {
        AiMoveCandidate deckMove = chooseRolloutMove(List.of(drawn), simTable, activeEarned, otherEarned, true);
        if (deckMove != null && deckMove.takenCard() != null) {
            simTable.removeIf(c -> Objects.equals(c.id(), deckMove.takenCard().id()));
            activeEarned.add(drawn);
            activeEarned.add(deckMove.takenCard());
        } else {
            simTable.add(drawn);
        }
    }

    private AiMoveCandidate chooseRolloutMove(List<AiCardDTO> activeHand, List<AiCardDTO> simTable,
                                              List<AiCardDTO> activeEarned, List<AiCardDTO> otherEarned, boolean fromDeck) {
        List<AiMoveCandidate> legal = generateLegalMoves(activeHand, simTable, fromDeck);
        if (legal.isEmpty()) {
            return null;
        }
        if (legal.size() == 1 || AiRandom.nextDouble() < ROLLOUT_EPSILON) {
            return legal.get(AiRandom.nextInt(legal.size()));
        }

        AiMoveCandidate best = legal.get(0);
        double bestVal = Double.NEGATIVE_INFINITY;
        for (AiMoveCandidate mp : legal) {
            double val;
            if (mp.takenCard() != null) {
                val = AiRuleEvaluator.cardValue(mp.playedCard()) + AiRuleEvaluator.cardValue(mp.takenCard());
                if (AiRuleEvaluator.isShikoCard(mp.playedCard()) || AiRuleEvaluator.isShikoCard(mp.takenCard())) {
                    val += 40.0;
                }
                if (AiRuleEvaluator.isNanatanCard(mp.playedCard()) || AiRuleEvaluator.isNanatanCard(mp.takenCard())) {
                    val += 20.0;
                }
                if (countMonth(activeEarned, mp.takenCard().month()) >= 2) {
                    val += 25.0;
                }
                if (countMonth(otherEarned, mp.takenCard().month()) >= 2) {
                    val += 20.0;
                }
            } else {
                val = -(AiRuleEvaluator.cardValue(mp.playedCard()) * 2.0 + (AiRuleEvaluator.isBogeyman(mp.playedCard()) ? 60.0 : 0.0));
            }
            if (val > bestVal) {
                bestVal = val;
                best = mp;
            }
        }
        return best;
    }

    private long countMonth(List<AiCardDTO> cards, Integer month) {
        if (cards == null || month == null) {
            return 0L;
        }
        return cards.stream().filter(c -> c != null && Objects.equals(month, c.month())).count();
    }

    private double evaluateAdvantage(List<AiCardDTO> simMyEarned, List<AiCardDTO> simOppEarned) {
        if (AiRuleEvaluator.wouldCreateImmediateVictory(simMyEarned)) {
            return 2000.0;
        }
        if (AiRuleEvaluator.wouldCreateImmediateVictory(simOppEarned)) {
            return -2000.0;
        }
        int myScore = AiRuleEvaluator.capturedScore(simMyEarned);
        int oppScore = AiRuleEvaluator.capturedScore(simOppEarned);
        double myProg = AiRuleEvaluator.yakuProgressAgainstOpponent(simMyEarned, simOppEarned);
        double oppProg = AiRuleEvaluator.yakuProgressAgainstOpponent(simOppEarned, simMyEarned);
        return (myScore - oppScore) + 0.35 * (myProg - oppProg);
    }

    private List<AiMoveCandidate> generateLegalMoves(List<AiCardDTO> handCards, List<AiCardDTO> tableCards, boolean fromDeck) {
        List<AiMoveCandidate> captures = new ArrayList<>();
        for (AiCardDTO hc : handCards) {
            for (AiCardDTO tc : tableCards) {
                boolean matches = fromDeck
                        ? AiRuleEvaluator.canMatchFromDeck(hc, tc)
                        : AiRuleEvaluator.canMatchFromHand(hc, tc);
                if (matches) {
                    captures.add(new AiMoveCandidate(hc, tc, AiRuleEvaluator.cardValue(hc) + AiRuleEvaluator.cardValue(tc), "CAPTURE"));
                }
            }
        }
        if (!captures.isEmpty()) {
            return captures;
        }
        List<AiMoveCandidate> discards = new ArrayList<>(handCards.size());
        for (AiCardDTO hc : handCards) {
            discards.add(new AiMoveCandidate(hc, null, -AiRuleEvaluator.cardValue(hc), "DISCARD"));
        }
        return discards;
    }

    private void applyMove(List<AiCardDTO> activeHand, List<AiCardDTO> simTable, List<AiCardDTO> activeEarned, AiMoveCandidate move) {
        activeHand.removeIf(c -> Objects.equals(c.id(), move.playedCard().id()));
        if (move.takenCard() != null) {
            simTable.removeIf(c -> Objects.equals(c.id(), move.takenCard().id()));
            activeEarned.add(move.playedCard());
            activeEarned.add(move.takenCard());
        } else {
            simTable.add(move.playedCard());
        }
    }
}
