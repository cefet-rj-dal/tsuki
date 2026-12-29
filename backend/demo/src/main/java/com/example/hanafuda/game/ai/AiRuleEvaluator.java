package com.example.hanafuda.game.ai;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.example.hanafuda.domain.dto.AiCardDTO;

public final class AiRuleEvaluator {

    public static final String BOGEYMAN_CARD_ID = "nov-ko";
    public static final Set<String> FIFTY_POINT_CARD_IDS = Set.of(
            "jan-ko", "feb-tane", "mar-ko", "aug-ko", "nov-ko", "dec-ko");
    public static final Set<Integer> SCORING_FAMILY_MONTHS = Set.of(1, 2, 3, 4, 8, 10, 12);
    public static final int NIZORO_MONTH = 11;

    private static final Set<String> SHIKO = Set.of("jan-ko", "mar-ko", "aug-ko", "dec-ko");
    private static final Set<String> MATSU_KIRIBOZU = Set.of("jan-ko", "aug-ko", "dec-ko");
    private static final Set<String> OOZAN = Set.of("jan-ko", "feb-tane", "mar-ko");
    private static final Set<String> TEPO = Set.of("mar-ko", "aug-ko", "sep-tane");
    private static final Set<String> HANAMI_ZAKE = Set.of("mar-ko", "sep-tane");
    private static final Set<String> TSUKIMI_ZAKE = Set.of("aug-ko", "sep-tane");
    private static final Set<String> INO_SHIKA_CHO = Set.of("jun-tane", "oct-tane", "jul-tane");
    private static final Set<String> AKATAN = Set.of("apr-tan", "may-tan", "jul-tan");
    private static final Set<String> AOTAN = Set.of("jun-tan", "sep-tan", "oct-tan");
    private static final Set<String> COSAN = Set.of("jan-tan", "feb-tan", "mar-tan");

    private AiRuleEvaluator() {
    }

    public record YakuSummary(int score, List<String> yakuNames, boolean shiko, boolean nanatan) {
    }

    public static int cardValue(AiCardDTO card) {
        if (card == null) {
            return 0;
        }
        if (card.id() != null && FIFTY_POINT_CARD_IDS.contains(card.id().trim().toLowerCase())) {
            return 50;
        }
        return switch (safeType(card.type())) {
            case "hikari" -> 50;
            case "tane", "tanzaku" -> 10;
            default -> 0;
        };
    }

    public static int cardValue(String cardId) {
        if (cardId == null || cardId.isBlank()) {
            return 0;
        }
        String normalized = cardId.trim().toLowerCase();
        if (FIFTY_POINT_CARD_IDS.contains(normalized)) {
            return 50;
        }
        String type = AiCardCatalog.typeFromId(normalized);
        if ("hikari".equals(type)) {
            return 50;
        }
        if ("tane".equals(type) || "tanzaku".equals(type)) {
            return 10;
        }
        return 0;
    }

    public static boolean canMatchFromHand(AiCardDTO handCard, AiCardDTO tableCard) {
        if (handCard == null || tableCard == null) {
            return false;
        }
        if (handCard.month() != null && Objects.equals(handCard.month(), tableCard.month())) {
            return true;
        }
        return BOGEYMAN_CARD_ID.equalsIgnoreCase(handCard.id()) && cardValue(tableCard) > 0;
    }

    public static boolean canMatchFromDeck(AiCardDTO deckCard, AiCardDTO tableCard) {
        if (deckCard == null || tableCard == null) {
            return false;
        }
        if (deckCard.month() != null && Objects.equals(deckCard.month(), tableCard.month())) {
            return true;
        }
        if (BOGEYMAN_CARD_ID.equalsIgnoreCase(deckCard.id()) && cardValue(tableCard) > 0) {
            return true;
        }
        return BOGEYMAN_CARD_ID.equalsIgnoreCase(tableCard.id()) && cardValue(deckCard) > 0;
    }

    public static boolean canMatchFromHand(String handCardId, String tableCardId) {
        if (handCardId == null || tableCardId == null) {
            return false;
        }
        Integer handMonth = AiCardCatalog.monthFromId(handCardId);
        Integer tableMonth = AiCardCatalog.monthFromId(tableCardId);
        if (handMonth != null && Objects.equals(handMonth, tableMonth)) {
            return true;
        }
        return BOGEYMAN_CARD_ID.equalsIgnoreCase(handCardId) && cardValue(tableCardId) > 0;
    }

    public static boolean canMatchFromDeck(String deckCardId, String tableCardId) {
        if (deckCardId == null || tableCardId == null) {
            return false;
        }
        Integer deckMonth = AiCardCatalog.monthFromId(deckCardId);
        Integer tableMonth = AiCardCatalog.monthFromId(tableCardId);
        if (deckMonth != null && Objects.equals(deckMonth, tableMonth)) {
            return true;
        }
        if (BOGEYMAN_CARD_ID.equalsIgnoreCase(deckCardId) && cardValue(tableCardId) > 0) {
            return true;
        }
        return BOGEYMAN_CARD_ID.equalsIgnoreCase(tableCardId) && cardValue(deckCardId) > 0;
    }

    public static int familyBonus(List<AiCardDTO> capturedCards) {
        Map<Integer, Long> byMonth = monthCounts(capturedCards);
        int bonus = 0;

        for (Map.Entry<Integer, Long> entry : byMonth.entrySet()) {
            if (entry.getValue() >= 4L) {
                if (Objects.equals(entry.getKey(), NIZORO_MONTH)) {
                    bonus += 200;
                } else if (SCORING_FAMILY_MONTHS.contains(entry.getKey())) {
                    bonus += 50;
                }
            }
        }

        return bonus;
    }

    public static YakuSummary evaluateYaku(List<AiCardDTO> capturedCards) {
        Set<String> ids = cardIds(capturedCards);
        List<String> yaku = new ArrayList<>();
        int score = 0;

        if (ids.containsAll(SHIKO)) {
            yaku.add("Shiko");
            score += 600;
        }

        if (ids.containsAll(MATSU_KIRIBOZU)) {
            yaku.add("Matsu Kiribozu");
            score += 150;
        }

        if (ids.containsAll(OOZAN)) {
            yaku.add("Oozan");
            score += 150;
        }

        if (ids.containsAll(TEPO)) {
            yaku.add("Teppo");
            score += 100;
        }

        if (ids.containsAll(HANAMI_ZAKE)) {
            yaku.add("Hanami-zake");
            score += 100;
        }

        if (ids.containsAll(TSUKIMI_ZAKE)) {
            yaku.add("Tsukimi-zake");
            score += 100;
        }

        if (ids.containsAll(INO_SHIKA_CHO)) {
            yaku.add("Ino Shika Cho");
            score += 300;
        }

        if (ids.containsAll(AKATAN)) {
            yaku.add("Akatan");
            score += 100;
        }

        if (ids.containsAll(AOTAN)) {
            yaku.add("Aotan");
            score += 100;
        }

        if (ids.containsAll(COSAN)) {
            yaku.add("Cosan");
            score += 150;
        }

        boolean nanatan = countRibbonCards(capturedCards) >= 7;
        if (nanatan) {
            yaku.add("Nanatan");
            score += 600;
        }

        return new YakuSummary(score, yaku, ids.containsAll(SHIKO), nanatan);
    }

    public static int capturedScore(List<AiCardDTO> capturedCards) {
        int score = capturedCards == null ? 0 : capturedCards.stream().mapToInt(AiRuleEvaluator::cardValue).sum();
        score += familyBonus(capturedCards);
        score += evaluateYaku(capturedCards).score();
        return score;
    }

    public static int yakuProgressScore(List<AiCardDTO> capturedCards, List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        Set<String> capturedIds = cardIds(capturedCards);
        Set<String> reachableIds = new HashSet<>(capturedIds);
        reachableIds.addAll(cardIds(hand));
        reachableIds.addAll(cardIds(tableCards));

        int progress = 0;
        progress += progressForSet(capturedIds, reachableIds, SHIKO, 600, true);
        progress += progressForSet(capturedIds, reachableIds, MATSU_KIRIBOZU, 150, false);
        progress += progressForSet(capturedIds, reachableIds, OOZAN, 150, false);
        progress += progressForSet(capturedIds, reachableIds, TEPO, 100, false);
        progress += progressForSet(capturedIds, reachableIds, HANAMI_ZAKE, 100, false);
        progress += progressForSet(capturedIds, reachableIds, TSUKIMI_ZAKE, 100, false);
        progress += progressForSet(capturedIds, reachableIds, INO_SHIKA_CHO, 300, false);
        progress += progressForSet(capturedIds, reachableIds, AKATAN, 100, false);
        progress += progressForSet(capturedIds, reachableIds, AOTAN, 100, false);
        progress += progressForSet(capturedIds, reachableIds, COSAN, 150, false);

        int capturedRibbons = countRibbonCards(capturedCards);
        int reachableRibbons = capturedRibbons + countRibbonCards(hand) + countRibbonCards(tableCards);
        if (reachableRibbons >= 7) {
            progress += capturedRibbons * capturedRibbons * 8;
            if (capturedRibbons >= 6) {
                progress += 220;
            }
        }

        Map<Integer, Long> monthCounts = monthCounts(capturedCards);
        for (Map.Entry<Integer, Long> entry : monthCounts.entrySet()) {
            Integer month = entry.getKey();
            if (!Objects.equals(month, NIZORO_MONTH) && !SCORING_FAMILY_MONTHS.contains(month)) {
                continue;
            }
            long count = entry.getValue() == null ? 0 : entry.getValue();
            if (count >= 2) {
                progress += count * count * (Objects.equals(month, NIZORO_MONTH) ? 12 : 5);
            }
            if (count == 3) {
                progress += Objects.equals(month, NIZORO_MONTH) ? 90 : 30;
            }
        }

        return progress;
    }

    public static int discardRisk(AiCardDTO card, List<AiCardDTO> capturedCards) {
        if (card == null) {
            return 0;
        }

        int risk = cardValue(card) * 3;
        if (card.tags() != null) {
            if (card.tags().contains("red_poetry") || card.tags().contains("blue_tanzaku")) {
                risk += 18;
            }
            if (card.tags().contains("sake_cup") || card.tags().contains("moon") || card.tags().contains("curtain")) {
                risk += 28;
            }
        }

        int monthCount = (int) monthCounts(capturedCards).getOrDefault(card.month(), 0L).longValue();
        if (monthCount >= 2) {
            risk += monthCount * 12;
        }

        return risk;
    }

    public static boolean completesFamily(List<AiCardDTO> capturedCards, Integer month) {
        if (month == null) {
            return false;
        }
        return monthCounts(capturedCards).getOrDefault(month, 0L) >= 4L;
    }

    public static boolean wouldCreateImmediateVictory(List<AiCardDTO> capturedCards) {
        YakuSummary yaku = evaluateYaku(capturedCards);
        return yaku.shiko() || yaku.nanatan();
    }

    public static int movePotential(List<AiCardDTO> capturedCards, AiCardDTO playedCard, AiCardDTO takenCard, List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        List<AiCardDTO> nextCaptured = new ArrayList<>(capturedCards == null ? List.of() : capturedCards);
        nextCaptured.add(playedCard);
        if (takenCard != null) {
            nextCaptured.add(takenCard);
        }

        int immediate = cardValue(playedCard) + cardValue(takenCard);
        int capturedScore = capturedScore(nextCaptured);
        int family = familyBonus(nextCaptured);
        int yakuScore = evaluateYaku(nextCaptured).score();
        int future = futureOpportunity(nextCaptured, hand, tableCards);
        return immediate + capturedScore + family + yakuScore + future;
    }

    public static int futureOpportunity(List<AiCardDTO> capturedCards, List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
        int pressure = AiMovePlanner.tablePressure(tableCards, hand);
        int handSynergy = AiMovePlanner.handSynergy(hand);
        int futureCapture = AiMovePlanner.bestFutureCapture(hand, tableCards);
        int currentScore = capturedScore(capturedCards);
        int openCaptureCount = 0;

        if (hand != null && tableCards != null) {
            for (AiCardDTO handCard : hand) {
                if (handCard == null || handCard.month() == null) {
                    continue;
                }

                boolean hasMatch = tableCards.stream()
                        .anyMatch(tableCard -> tableCard != null && Objects.equals(tableCard.month(), handCard.month()));
                if (hasMatch) {
                    openCaptureCount++;
                }
            }
        }

        return Math.max(0, futureCapture + handSynergy + openCaptureCount * 4 + currentScore / 12 - pressure / 8);
    }

    public static Set<String> cardIds(List<AiCardDTO> cards) {
        if (cards == null || cards.isEmpty()) {
            return Set.of();
        }
        return cards.stream()
                .filter(Objects::nonNull)
                .map(AiCardDTO::id)
                .filter(id -> id != null && !id.isBlank())
                .collect(Collectors.toCollection(HashSet::new));
    }

    public static int countRibbonCards(List<AiCardDTO> cards) {
        if (cards == null || cards.isEmpty()) {
            return 0;
        }

        return (int) cards.stream()
                .filter(Objects::nonNull)
                .filter(card -> "tanzaku".equalsIgnoreCase(card.type()))
                .count();
    }

    private static int countType(List<AiCardDTO> cards, String type) {
        if (cards == null || cards.isEmpty()) {
            return 0;
        }

        return (int) cards.stream()
                .filter(card -> card != null && type.equalsIgnoreCase(card.type()))
                .count();
    }

    private static int progressForSet(Set<String> capturedIds, Set<String> reachableIds, Set<String> requiredIds, int completedScore, boolean instantWin) {
        long capturedCount = requiredIds.stream().filter(capturedIds::contains).count();
        long reachableCount = requiredIds.stream().filter(reachableIds::contains).count();

        if (capturedCount == requiredIds.size()) {
            return instantWin ? completedScore + 1800 : completedScore;
        }

        if (reachableCount < requiredIds.size()) {
            return 0;
        }

        double ratio = capturedCount / (double) requiredIds.size();
        int base = (int) Math.round(completedScore * ratio * ratio * 0.45);
        if (requiredIds.size() - capturedCount == 1) {
            base += instantWin ? 420 : completedScore / 2;
        }
        return base;
    }

    private static Map<Integer, Long> monthCounts(List<AiCardDTO> cards) {
        if (cards == null || cards.isEmpty()) {
            return Map.of();
        }

        return cards.stream()
                .filter(Objects::nonNull)
                .filter(card -> card.month() != null)
                .collect(Collectors.groupingBy(AiCardDTO::month, Collectors.counting()));
    }

    public static boolean isShikoCard(AiCardDTO card) {
        return card != null && card.id() != null && SHIKO.contains(card.id().trim().toLowerCase());
    }

    public static boolean isNanatanCard(AiCardDTO card) {
        return card != null && "tanzaku".equalsIgnoreCase(safeType(card.type()));
    }

    public static boolean isBogeyman(AiCardDTO card) {
        return card != null && card.id() != null && BOGEYMAN_CARD_ID.equalsIgnoreCase(card.id().trim());
    }

    public static double yakuProgressAgainstOpponent(List<AiCardDTO> earned, List<AiCardDTO> opponentEarned) {
        Set<String> ownedIds = cardIds(earned);
        Set<String> oppIds = cardIds(opponentEarned);
        double progress = 0.0;
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, SHIKO, 600, true);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, MATSU_KIRIBOZU, 150, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, OOZAN, 150, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, TEPO, 100, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, HANAMI_ZAKE, 100, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, TSUKIMI_ZAKE, 100, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, INO_SHIKA_CHO, 300, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, AKATAN, 100, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, AOTAN, 100, false);
        progress += comboProgressAgainstOpponent(ownedIds, oppIds, COSAN, 150, false);

        int myRibbons = countRibbonCards(earned);
        int oppRibbons = countRibbonCards(opponentEarned);
        if (myRibbons > 0 && (10 - oppRibbons) >= 7) {
            if (myRibbons >= 7) {
                progress += 600.0;
            } else {
                double ratio = myRibbons / 7.0;
                progress += 600.0 * ratio * ratio * 0.55;
                if (myRibbons == 6) {
                    progress += 120.0;
                }
            }
        }

        Map<Integer, Long> myMonths = monthCounts(earned);
        Map<Integer, Long> oppMonths = monthCounts(opponentEarned);
        for (Map.Entry<Integer, Long> entry : myMonths.entrySet()) {
            Integer month = entry.getKey();
            if (!Objects.equals(month, NIZORO_MONTH) && !SCORING_FAMILY_MONTHS.contains(month)) {
                continue;
            }
            if (oppMonths.getOrDefault(month, 0L) > 0L) {
                continue;
            }
            long owned = entry.getValue();
            double famScore = Objects.equals(month, NIZORO_MONTH) ? 200.0 : 50.0;
            if (owned >= 4L) {
                progress += famScore;
            } else {
                double ratio = owned / 4.0;
                progress += famScore * ratio * ratio * 0.35;
                if (owned == 3L) {
                    progress += 35.0;
                }
            }
        }
        return progress;
    }

    private static double comboProgressAgainstOpponent(Set<String> ownedIds, Set<String> oppIds, Set<String> combo, int score, boolean special) {
        long owned = combo.stream().filter(ownedIds::contains).count();
        if (owned == 0) {
            return 0.0;
        }
        long blocked = combo.stream().filter(oppIds::contains).count();
        if (blocked > 0) {
            return 0.0;
        }
        if (owned >= combo.size()) {
            return score;
        }
        double ratio = (double) owned / combo.size();
        double weight = special ? 0.55 : 0.35;
        double value = score * ratio * ratio * weight;
        if (owned == combo.size() - 1) {
            value += special ? 120.0 : 35.0;
        }
        return value;
    }

    public static double opponentThreatValue(AiCardDTO card, List<AiCardDTO> oppEarned, List<AiCardDTO> myEarned) {
        if (card == null) {
            return 0.0;
        }
        List<AiCardDTO> safeOpp = oppEarned == null ? List.of() : oppEarned;
        int beforeScore = capturedScore(safeOpp);
        double beforeProgress = yakuProgressAgainstOpponent(safeOpp, myEarned);

        List<AiCardDTO> withCard = new ArrayList<>(safeOpp.size() + 1);
        withCard.addAll(safeOpp);
        withCard.add(card);

        int afterScore = capturedScore(withCard);
        double afterProgress = yakuProgressAgainstOpponent(withCard, myEarned);

        double threat = (afterScore - beforeScore) * 1.4 + (afterProgress - beforeProgress) * 1.2 + cardValue(card) * 0.8;
        if (wouldCreateImmediateVictory(withCard) && !wouldCreateImmediateVictory(safeOpp)) {
            threat += 1200.0;
        }
        if (isShikoCard(card)) {
            threat += 55.0;
        }
        if (isNanatanCard(card)) {
            threat += 35.0;
        }
        if (isBogeyman(card)) {
            threat += 65.0;
        }
        long oppFamilyCount = card.month() == null ? 0L : monthCounts(safeOpp).getOrDefault(card.month(), 0L);
        if (oppFamilyCount >= 2L) {
            threat += oppFamilyCount * 22.0;
        }
        return threat;
    }

    public static double discardRiskAgainstOpponent(AiCardDTO card, List<AiCardDTO> myEarned, List<AiCardDTO> oppEarned) {
        if (card == null) {
            return 0.0;
        }
        double risk = cardValue(card) * 2.5;
        if (isShikoCard(card)) {
            risk += 60.0;
        }
        if (isNanatanCard(card)) {
            risk += 30.0;
        }
        if (isBogeyman(card)) {
            risk += 85.0;
        }
        long myFamilyCount = card.month() == null ? 0L : monthCounts(myEarned).getOrDefault(card.month(), 0L);
        if (myFamilyCount >= 2L) {
            risk += myFamilyCount * 15.0;
        }
        risk += opponentThreatValue(card, oppEarned, myEarned) * 0.65;
        return risk;
    }

    public static boolean isOpponentThreateningSpecial(List<AiCardDTO> oppEarned) {
        if (oppEarned == null || oppEarned.isEmpty()) {
            return false;
        }
        long shikoCount = oppEarned.stream().filter(AiRuleEvaluator::isShikoCard).count();
        long nanatanCount = oppEarned.stream().filter(AiRuleEvaluator::isNanatanCard).count();
        return shikoCount >= 2 || nanatanCount >= 4;
    }

    public static List<AiCardDTO> invisibleCards(List<AiCardDTO> myHand, List<AiCardDTO> myEarned, List<AiCardDTO> oppEarned, List<AiCardDTO> tableCards) {
        Set<String> visible = new HashSet<>();
        visible.addAll(cardIds(myHand));
        visible.addAll(cardIds(myEarned));
        visible.addAll(cardIds(oppEarned));
        visible.addAll(cardIds(tableCards));
        return AiCardCatalog.allCards().stream()
                .filter(card -> !visible.contains(card.id()))
                .toList();
    }

    private static String safeType(String type) {
        return type == null ? "" : type.trim().toLowerCase();
    }
}
