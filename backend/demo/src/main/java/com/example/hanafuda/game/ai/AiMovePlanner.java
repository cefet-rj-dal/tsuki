package com.example.hanafuda.game.ai;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import com.example.hanafuda.domain.dto.AiCardDTO;

public final class AiMovePlanner {

    public record ProjectedState(List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards) {
    }

    private AiMovePlanner() {
    }

    public static List<AiMoveCandidate> legalMoves(AiGameStateView view) {
        if (view == null) {
            return List.of();
        }
        return legalMoves(view.hand(), view.tableCards(), view.capturedCards(), isCaptureRequired(view), isAdvancedMode(view));
    }

    public static List<AiMoveCandidate> legalMoves(List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        return legalMoves(hand, tableCards, List.of(), false, true);
    }

    public static List<AiMoveCandidate> legalMoves(List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards, boolean captureRequired, boolean allowDiscardWhenCapturable) {
        List<AiMoveCandidate> moves = new ArrayList<>();
        if (hand == null || hand.isEmpty()) {
            return moves;
        }

        List<AiCardDTO> safeTable = tableCards == null ? List.of() : tableCards;
        List<AiCardDTO> safeCaptured = capturedCards == null ? List.of() : capturedCards;
        boolean hasCapture = false;
        List<AiCardDTO> unmatchedCards = new ArrayList<>();

        for (AiCardDTO handCard : hand) {
            if (handCard == null) {
                continue;
            }

            List<AiCardDTO> matches = safeTable.stream()
                    .filter(tableCard -> tableCard != null && Objects.equals(handCard.month(), tableCard.month()))
                    .toList();

            if (matches.isEmpty()) {
                unmatchedCards.add(handCard);
                continue;
            }

            hasCapture = true;
            for (AiCardDTO tableCard : matches) {
                moves.add(new AiMoveCandidate(handCard, tableCard, evaluateMove(handCard, tableCard, hand, safeTable, safeCaptured), "CAPTURE"));
            }
        }

        final boolean captureOnly = hasCapture && (captureRequired || !allowDiscardWhenCapturable);
        if (!hasCapture) {
            for (AiCardDTO handCard : unmatchedCards) {
                moves.add(new AiMoveCandidate(handCard, null, evaluateMove(handCard, null, hand, safeTable, safeCaptured), "PLAY"));
            }
            return moves;
        }

        if (captureOnly) {
            return moves;
        }

        // With an optional capture, each non-capture action appears exactly once.
        for (AiCardDTO handCard : hand) {
            if (handCard == null) {
                continue;
            }
            moves.add(new AiMoveCandidate(handCard, null, evaluateMove(handCard, null, hand, safeTable, safeCaptured) - 6, "DISCARD"));
        }

        return moves;
    }

    public static AiMoveCandidate randomMove(List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        List<AiMoveCandidate> moves = legalMoves(hand, tableCards);
        if (moves.isEmpty()) {
            return null;
        }
        return moves.get(AiRandom.nextInt(moves.size()));
    }

    public static AiMoveCandidate greedyMove(List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        return legalMoves(hand, tableCards).stream()
                .max(candidateComparator())
                .orElse(null);
    }

    public static AiMoveCandidate bestScoredMove(List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        return legalMoves(hand, tableCards).stream()
                .max(candidateComparator())
                .orElse(null);
    }

    public static ProjectedState applyMove(List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards, AiMoveCandidate move) {
        List<AiCardDTO> nextHand = new ArrayList<>(hand == null ? List.of() : hand);
        List<AiCardDTO> nextTable = new ArrayList<>(tableCards == null ? List.of() : tableCards);
        List<AiCardDTO> nextCaptured = new ArrayList<>(capturedCards == null ? List.of() : capturedCards);

        if (move == null || move.playedCard() == null) {
            return new ProjectedState(nextHand, nextTable, nextCaptured);
        }

        nextHand.removeIf(card -> card != null && Objects.equals(card.id(), move.playedCard().id()));

        if (move.takenCard() != null) {
            nextTable.removeIf(card -> card != null && Objects.equals(card.id(), move.takenCard().id()));
            nextCaptured.add(move.playedCard());
            nextCaptured.add(move.takenCard());
        } else {
            nextTable.add(move.playedCard());
        }

        return new ProjectedState(nextHand, nextTable, nextCaptured);
    }

    public static int evaluateMove(AiCardDTO playedCard, AiCardDTO takenCard, List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards) {
        int score = 0;
        int takenValue = AiRuleEvaluator.cardValue(takenCard);
        List<AiCardDTO> nextCaptured = new ArrayList<>(capturedCards == null ? List.of() : capturedCards);
        if (takenCard != null) {
            nextCaptured.add(playedCard);
            nextCaptured.add(takenCard);
            score += 140 + AiRuleEvaluator.cardValue(playedCard) * 2 + takenValue * 4;
        } else {
            score -= 8 + AiRuleEvaluator.discardRisk(playedCard, capturedCards);
        }

        score += AiRuleEvaluator.familyBonus(nextCaptured);
        score += AiRuleEvaluator.evaluateYaku(nextCaptured).score();
        score += AiRuleEvaluator.futureOpportunity(nextCaptured, hand, tableCards);
        score += AiRuleEvaluator.yakuProgressScore(nextCaptured, hand, tableCards);
        if (AiRuleEvaluator.wouldCreateImmediateVictory(nextCaptured)) {
            score += 5000;
        }
        score += monthPotentialBonus(hand, tableCards, playedCard.month()) * 3;
        score += specialTagBonus(playedCard) + specialTagBonus(takenCard);
        score -= tablePressure(tableCards, hand) / 10;
        return score;
    }

    public static double evaluatePosition(List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards) {
        List<AiMoveCandidate> moves = legalMoves(hand, tableCards);
        if (moves.isEmpty()) {
            return -tablePressure(tableCards, hand);
        }

        double immediate = 0.0;
        double captureBias = 0.0;
        for (AiMoveCandidate move : moves) {
            immediate += move.score();
            if (move.takenCard() != null) {
                captureBias += AiRuleEvaluator.cardValue(move.takenCard()) + AiRuleEvaluator.cardValue(move.playedCard());
            } else {
                captureBias -= AiRuleEvaluator.cardValue(move.playedCard()) * 0.5;
            }
        }

        double avgImmediate = immediate / moves.size();
        double synergy = monthSynergy(hand) + monthSynergy(tableCards);
        double flex = moves.size() * 3.0;
        double captured = AiRuleEvaluator.capturedScore(capturedCards);
        double yakuProgress = AiRuleEvaluator.yakuProgressScore(capturedCards, hand, tableCards);
        double familyPressure = tablePressure(tableCards, hand);
        double terminal = AiRuleEvaluator.wouldCreateImmediateVictory(capturedCards) ? 5000.0 : 0.0;
        return terminal + avgImmediate * 0.35 + captureBias * 0.25 + synergy * 0.2 + flex + captured * 0.18 + yakuProgress * 0.7 - familyPressure * 0.35;
    }

    public static double candidatePriority(AiMoveCandidate candidate) {
        if (candidate == null) {
            return Double.NEGATIVE_INFINITY;
        }

        double base = candidate.score();
        if (candidate.takenCard() != null) {
            base += AiRuleEvaluator.cardValue(candidate.takenCard()) * 2.0;
            base += AiRuleEvaluator.cardValue(candidate.playedCard());
        } else {
            base -= AiRuleEvaluator.discardRisk(candidate.playedCard(), List.of());
        }
        return base;
    }

    public static double rolloutBias(AiMoveCandidate candidate) {
        if (candidate == null) {
            return 0.0;
        }

        double bias = Math.max(1.0, candidatePriority(candidate));
        if (candidate.takenCard() != null) {
            bias += 18.0 + AiRuleEvaluator.cardValue(candidate.takenCard());
        }
        return bias;
    }

    public static int cardValue(AiCardDTO card) {
        return AiRuleEvaluator.cardValue(card);
    }

    public static int monthPotentialBonus(List<AiCardDTO> hand, List<AiCardDTO> tableCards, Integer month) {
        if (month == null) {
            return 0;
        }

        long sameMonthInHand = countMonth(hand, month);
        long sameMonthOnTable = countMonth(tableCards, month);
        return (int) ((sameMonthInHand * 5) + (sameMonthOnTable * 3));
    }

    public static int tablePressure(List<AiCardDTO> tableCards, List<AiCardDTO> hand) {
        if (tableCards == null || tableCards.isEmpty()) {
            return 0;
        }

        int pressure = 0;
        for (AiCardDTO tableCard : tableCards) {
            if (tableCard == null) {
                continue;
            }

            boolean matchedInHand = hand != null && hand.stream()
                    .filter(Objects::nonNull)
                    .anyMatch(card -> Objects.equals(card.month(), tableCard.month()));

            int weight = matchedInHand ? 1 : 2;
            pressure += cardValue(tableCard) * weight;
        }

        return pressure;
    }

    public static int handSynergy(List<AiCardDTO> hand) {
        return monthSynergy(hand);
    }

    public static int bestFutureCapture(List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        if (hand == null || hand.isEmpty() || tableCards == null || tableCards.isEmpty()) {
            return 0;
        }

        int best = 0;
        for (AiCardDTO handCard : hand) {
            if (handCard == null || handCard.month() == null) {
                continue;
            }

            int matchedValue = tableCards.stream()
                    .filter(card -> card != null && Objects.equals(card.month(), handCard.month()))
                    .mapToInt(AiMovePlanner::cardValue)
                    .max()
                    .orElse(0);

            if (matchedValue > 0) {
                best = Math.max(best, cardValue(handCard) + matchedValue);
            }
        }

        return best;
    }

    public static int futureOpportunity(List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        if (hand == null || hand.isEmpty()) {
            return 0;
        }

        int capturePotential = 0;
        int captureCount = 0;

        for (AiCardDTO handCard : hand) {
            if (handCard == null || handCard.month() == null) {
                continue;
            }

            boolean hasMatch = tableCards != null && tableCards.stream()
                    .anyMatch(card -> card != null && Objects.equals(card.month(), handCard.month()));

            if (hasMatch) {
                captureCount++;
                capturePotential += cardValue(handCard) + monthPotentialBonus(hand, tableCards, handCard.month());
            }
        }

        return bestFutureCapture(hand, tableCards) + monthSynergy(hand) + captureCount * 2 + capturePotential / 3;
    }

    private static double candidateComparatorScore(AiMoveCandidate candidate) {
        return candidatePriority(candidate) + candidateReasonBonus(candidate);
    }

    private static java.util.Comparator<AiMoveCandidate> candidateComparator() {
        return java.util.Comparator.comparingDouble(AiMovePlanner::candidateComparatorScore)
                .thenComparing(candidate -> cardValue(candidate.playedCard()), java.util.Comparator.reverseOrder())
                .thenComparing(candidate -> candidate.takenCard() == null ? 0 : cardValue(candidate.takenCard()), java.util.Comparator.reverseOrder());
    }

    private static double candidateReasonBonus(AiMoveCandidate candidate) {
        if (candidate == null) {
            return 0.0;
        }

        if (candidate.takenCard() != null) {
            return 10.0 + cardValue(candidate.takenCard()) * 0.35;
        }

        return -3.0;
    }

    private static long countMonth(List<AiCardDTO> cards, Integer month) {
        if (cards == null || cards.isEmpty()) {
            return 0;
        }

        return cards.stream()
                .filter(card -> card != null && Objects.equals(card.month(), month))
                .count();
    }

    private static int monthSynergy(List<AiCardDTO> cards) {
        if (cards == null || cards.isEmpty()) {
            return 0;
        }

        java.util.Map<Integer, Long> counts = cards.stream()
                .filter(Objects::nonNull)
                .filter(card -> card.month() != null)
                .collect(java.util.stream.Collectors.groupingBy(AiCardDTO::month, java.util.stream.Collectors.counting()));

        int bonus = 0;
        for (Long count : counts.values()) {
            if (count != null && count > 1) {
                bonus += (int) (count * count * 2);
            }
        }
        return bonus;
    }

    private static int specialTagBonus(AiCardDTO card) {
        if (card == null || card.tags() == null) {
            return 0;
        }

        int bonus = 0;
        if (card.tags().contains("red_poetry")) {
            bonus += 5;
        }
        if (card.tags().contains("blue_tanzaku")) {
            bonus += 5;
        }
        if (card.tags().contains("rain")) {
            bonus += 8;
        }
        return bonus;
    }

    public static boolean isCaptureRequired(AiGameStateView view) {
        if (view == null) {
            return false;
        }
        return Boolean.TRUE.equals(view.captureRequired()) || "BASIC".equalsIgnoreCase(view.gameMode());
    }

    public static boolean isAdvancedMode(AiGameStateView view) {
        if (view == null) {
            return true;
        }
        return !"BASIC".equalsIgnoreCase(view.gameMode());
    }
}
