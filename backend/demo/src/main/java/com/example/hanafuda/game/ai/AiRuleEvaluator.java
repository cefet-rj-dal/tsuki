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

    private static String safeType(String type) {
        return type == null ? "" : type.trim().toLowerCase();
    }
}
