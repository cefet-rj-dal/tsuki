package com.example.hanafuda.services.simulation;

import com.example.hanafuda.domain.dto.AiSimulationPlayerStatsDTO;
import com.example.hanafuda.domain.dto.AiSimulationRequestDTO;
import com.example.hanafuda.domain.dto.AiSimulationResponseDTO;
import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.domain.enums.MatchResult;
import com.example.hanafuda.domain.models.match.Match;
import com.example.hanafuda.domain.models.opponent.Opponent;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.MatchRepository;
import com.example.hanafuda.domain.repositories.OpponentRepository;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.game.GameState;
import com.example.hanafuda.game.Move;
import com.example.hanafuda.game.ai.AiCardCatalog;
import com.example.hanafuda.game.ai.AiRandom;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.AiRuleEvaluator;
import com.example.hanafuda.game.ai.AiStrategyRegistry;
import com.example.hanafuda.game.utils.GameStateUtils;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.UUID;

@Service
public class AiSimulationService {

    private static final int DEFAULT_MATCHES = 50;
    private static final int MAX_MATCHES = 500;
    private static final int DEFAULT_MAX_TURNS = 24;
    private static final int MAX_TURNS = 120;
    private static final int BALANCED_DEAL_ATTEMPTS = 400;
    private static final int BALANCED_DEAL_TARGET_DIFF = 18;

    private static final List<String> FULL_DECK = List.of(
            "jan-ko", "jan-tan", "jan-kasu-1", "jan-kasu-2",
            "feb-tane", "feb-tan", "feb-kasu-1", "feb-kasu-2",
            "mar-ko", "mar-tan", "mar-kasu-1", "mar-kasu-2",
            "apr-tane", "apr-tan", "apr-kasu-1", "apr-kasu-2",
            "may-tane", "may-tan", "may-kasu-1", "may-kasu-2",
            "jun-tane", "jun-tan", "jun-kasu-1", "jun-kasu-2",
            "jul-tane", "jul-tan", "jul-kasu-1", "jul-kasu-2",
            "aug-ko", "aug-tane", "aug-kasu-1", "aug-kasu-2",
            "sep-tane", "sep-tan", "sep-kasu-1", "sep-kasu-2",
            "oct-tane", "oct-tan", "oct-kasu-1", "oct-kasu-2",
            "nov-ko", "nov-tane", "nov-tan", "nov-kasu",
            "dec-ko", "dec-tane", "dec-kasu-1", "dec-kasu-2"
    );

    private static final List<String> SHIKO = List.of("jan-ko", "mar-ko", "aug-ko", "dec-ko");
    private static final List<String> MATSU_KIRIBOZU = List.of("jan-ko", "aug-ko", "dec-ko");
    private static final List<String> UME_MATSU_SAKURA = List.of("jan-ko", "feb-tane", "mar-ko");
    private static final List<String> TEPO = List.of("mar-ko", "aug-ko", "sep-tane");
    private static final List<String> HANAMI_IPAI = List.of("mar-ko", "sep-tane");
    private static final List<String> TSUKIMI_IPAI = List.of("aug-ko", "sep-tane");
    private static final List<String> INO_SHIKA_CHO = List.of("jun-tane", "jul-tane", "oct-tane");
    private static final List<String> ACATAN = List.of("apr-tan", "may-tan", "jul-tan");
    private static final List<String> AOTAN = List.of("jun-tan", "sep-tan", "oct-tan");
    private static final List<String> COSAN = List.of("jan-tan", "feb-tan", "mar-tan");

    private final AiStrategyRegistry aiStrategyRegistry;
    private final MatchRepository matchRepository;
    private final OpponentRepository opponentRepository;
    private final UserRepository userRepository;

    public AiSimulationService(
            AiStrategyRegistry aiStrategyRegistry,
            MatchRepository matchRepository,
            OpponentRepository opponentRepository,
            UserRepository userRepository) {
        this.aiStrategyRegistry = aiStrategyRegistry;
        this.matchRepository = matchRepository;
        this.opponentRepository = opponentRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public AiSimulationResponseDTO runAiVsAiSimulation(AiSimulationRequestDTO request, UUID observerUserId) {
        long startedAt = System.currentTimeMillis();
        AiAlgorithmType playerOneType = resolveAlgorithm(request == null ? null : request.playerOneAlgorithm(), AiAlgorithmType.RANDOM_PLAYER);
        AiAlgorithmType playerTwoType = resolveAlgorithm(request == null ? null : request.playerTwoAlgorithm(), AiAlgorithmType.MCTS_PLAYER);
        int matches = clamp(request == null ? null : request.matches(), DEFAULT_MATCHES, 1, MAX_MATCHES);
        int maxTurns = clamp(request == null ? null : request.maxTurns(), DEFAULT_MAX_TURNS, 2, MAX_TURNS);
        boolean counterbalanceSeats = request == null || request.counterbalanceSeats() == null || Boolean.TRUE.equals(request.counterbalanceSeats());
        boolean balancedDeals = request == null || request.balancedDeals() == null || Boolean.TRUE.equals(request.balancedDeals());
        boolean persistMatches = Boolean.TRUE.equals(request == null ? null : request.persistMatches());
        long dealSeed = request == null || request.dealSeed() == null
                ? new Random().nextLong()
                : request.dealSeed();

        User observer = persistMatches ? resolveObserver(observerUserId) : null;

        Aggregate aggregate = new Aggregate(playerOneType, playerTwoType);
        for (int i = 0; i < matches; i++) {
            boolean swappedSeats = counterbalanceSeats && i % 2 == 1;
            AiAlgorithmType seatOneType = swappedSeats ? playerTwoType : playerOneType;
            AiAlgorithmType seatTwoType = swappedSeats ? playerOneType : playerTwoType;
            GameState state = createInitialState(dealSeed + i, balancedDeals);
            SingleSimulationResult seatResult = AiRandom.withSeed(dealSeed + i, () -> runSingleMatch(state, seatOneType, seatTwoType, maxTurns));
            SingleSimulationResult result = swappedSeats
                    ? new SingleSimulationResult(seatResult.playerTwoScore(), seatResult.playerOneScore(), state, seatResult.terminationReason())
                    : seatResult;
            aggregate.add(result);
            if (persistMatches && observer != null) {
                Opponent opponent = resolveOpponent(seatTwoType);
                persistSimulation(observer, opponent, result.state());
            }
        }

        long elapsedMillis = System.currentTimeMillis() - startedAt;
        return aggregate.toResponse(matches, maxTurns, counterbalanceSeats, balancedDeals, persistMatches, dealSeed, elapsedMillis);
    }

    private SingleSimulationResult runSingleMatch(GameState state, AiAlgorithmType playerOneType, AiAlgorithmType playerTwoType, int maxTurns) {
        int guard = 0;
        String terminationReason = null;
        while (!isFinished(state) && guard < maxTurns) {
            if (handsAreEmpty(state)) {
                terminationReason = "HANDS_EXHAUSTED";
                break;
            }
            int actorIndex = "CPU".equalsIgnoreCase(state.getCurrentTurn()) ? 1 : 0;
            AiAlgorithmType algorithmType = actorIndex == 0 ? playerOneType : playerTwoType;
            AiMoveDecision decision = decideMove(state, actorIndex, algorithmType);
            if (decision == null || decision.move() == null || decision.move().getCardPlayed() == null) {
                terminationReason = "NO_LEGAL_MOVE";
                break;
            }
            applyPlayMove(state, actorIndex, decision.move());
            if (!isFinished(state) && actorStillHasCard(state, actorIndex, decision.move().getCardPlayed())) {
                terminationReason = "INVALID_MOVE";
                break;
            }
            if (!isFinished(state)) {
                applyDrawMove(state, actorIndex);
            }
            guard++;
        }

        if (terminationReason == null) {
            terminationReason = isFinished(state) ? "SPECIAL_VICTORY" : "MAX_TURNS";
        }
        finishByScore(state);
        return new SingleSimulationResult(state.getScoreUser(), state.getScoreOpponent(), state, terminationReason);
    }

    private AiMoveDecision decideMove(GameState state, int actorIndex, AiAlgorithmType algorithmType) {
        AiMoveContext context = actorIndex == 0
                ? AiMoveContext.fromUserPerspective(null, state, state.getTurnIndex())
                : AiMoveContext.fromOpponentPerspective(null, state, state.getTurnIndex());

        AiMoveDecision decision = aiStrategyRegistry.getRequiredStrategy(algorithmType).decide(context);
        if (actorIndex == 0 || decision == null || decision.move() == null) {
            return decision;
        }

        Move move = decision.move();
        move.setPlayer("CPU");
        return decision;
    }

    private void applyPlayMove(GameState state, int actorIndex, Move move) {
        List<String> hand = actorIndex == 0 ? state.getUserHand() : state.getOpponentHand();
        if (hand == null || !hand.contains(move.getCardPlayed())) {
            return;
        }

        resolvePlayedCard(state, actorIndex, move.getCardPlayed(), move.getCardTaken(), true);
        if (!isFinished(state)) {
            state.setCurrentTurn(actorIndex == 0 ? "PLAYER" : "CPU");
            state.setTurnPhase("DRAW");
        }
    }

    private void applyDrawMove(GameState state, int actorIndex) {
        List<String> drawPile = mutable(state.getDrawPile());
        if (drawPile.isEmpty()) {
            state.setCurrentTurn(actorIndex == 0 ? "CPU" : "PLAYER");
            state.setTurnPhase("PLAY");
            state.setTurnIndex(state.getTurnIndex() + 1);
            return;
        }

        String drawnCard = drawPile.remove(0);
        state.setDrawPile(drawPile);
        String takenCard = findBestMatchingCard(state.getTableCards(), drawnCard, false);
        resolvePlayedCard(state, actorIndex, drawnCard, takenCard, false);
        if (!isFinished(state)) {
            state.setPendingDrawnCard(null);
            state.setCurrentTurn(actorIndex == 0 ? "CPU" : "PLAYER");
            state.setTurnPhase("PLAY");
            state.setTurnIndex(state.getTurnIndex() + 1);
        }
    }

    private void resolvePlayedCard(GameState state, int actorIndex, String playedCard, String requestedTakenCard, boolean fromHand) {
        List<String> hand = actorIndex == 0 ? mutable(state.getUserHand()) : mutable(state.getOpponentHand());
        List<String> captured = actorIndex == 0 ? mutable(state.getUserCapturedCards()) : mutable(state.getOpponentCapturedCards());
        List<String> table = mutable(state.getTableCards());

        if (fromHand) {
            hand.remove(playedCard);
        }

        List<String> matchingCards = findMatchingCards(table, playedCard, fromHand);
        List<String> capturedTableCards = resolveCapturedTableCards(matchingCards, requestedTakenCard);
        if (capturedTableCards.isEmpty()) {
            table.add(playedCard);
        } else {
            table.removeAll(capturedTableCards);
            captured.add(playedCard);
            captured.addAll(capturedTableCards);
        }

        int score = computeScore(captured);
        Move recordedMove = Move.builder()
                .player(actorIndex == 0 ? "PLAYER" : "CPU")
                .cardPlayed(playedCard)
                .cardTaken(capturedTableCards.size() == 1 ? capturedTableCards.get(0) : null)
                .timestamp(LocalDateTime.now())
                .scoreAfterMove(score)
                .build();

        List<Move> moves = mutableMoves(state.getMoves());
        moves.add(recordedMove);
        state.setMoves(moves);
        state.setTableCards(table);
        if (actorIndex == 0) {
            state.setUserHand(hand);
            state.setUserCapturedCards(captured);
            state.setScoreUser(score);
        } else {
            state.setOpponentHand(hand);
            state.setOpponentCapturedCards(captured);
            state.setScoreOpponent(score);
        }

        if (hasSpecialVictory(captured)) {
            state.setStatus("FINISHED");
            state.setTurnPhase("SPECIAL_VICTORY");
            state.setEndTime(LocalDateTime.now());
        }
    }

    private List<String> resolveCapturedTableCards(List<String> matchingCards, String requestedTakenCard) {
        if (matchingCards.isEmpty()) {
            return List.of();
        }
        if (matchingCards.size() == 1) {
            return List.of(matchingCards.get(0));
        }
        if (requestedTakenCard != null && matchingCards.contains(requestedTakenCard)) {
            return List.of(requestedTakenCard);
        }
        String best = matchingCards.stream()
                .max(java.util.Comparator.comparingInt(this::cardValue))
                .orElse(matchingCards.get(0));
        return List.of(best);
    }

    private GameState createInitialState(long dealSeed, boolean balancedDeals) {
        Random random = new Random(dealSeed);
        Deal deal = balancedDeals ? createBalancedDeal(random) : createValidRandomDeal(random);
        return GameState.builder()
                .userHand(deal.userHand())
                .opponentHand(deal.opponentHand())
                .tableCards(deal.tableCards())
                .drawPile(deal.drawPile())
                .userCapturedCards(new ArrayList<>())
                .opponentCapturedCards(new ArrayList<>())
                .moves(new ArrayList<>())
                .currentTurn("PLAYER")
                .turnPhase("PLAY")
                .gameMode("AI_VS_AI")
                .captureRequired(Boolean.FALSE)
                .turnIndex(0)
                .scoreUser(0)
                .scoreOpponent(0)
                .status("IN_PROGRESS")
                .startTime(LocalDateTime.now())
                .build();
    }

    private Deal createBalancedDeal(Random random) {
        Deal bestDeal = null;
        int bestDiff = Integer.MAX_VALUE;

        for (int attempt = 0; attempt < BALANCED_DEAL_ATTEMPTS; attempt++) {
            Deal candidate = createRandomDeal(random);
            if (hasThreeOfSameFamily(candidate.tableCards())) {
                continue;
            }
            int diff = dealBalanceDiff(candidate);
            if (diff < bestDiff) {
                bestDiff = diff;
                bestDeal = candidate;
            }
            if (diff <= BALANCED_DEAL_TARGET_DIFF) {
                return candidate;
            }
        }

        return bestDeal == null ? createValidRandomDeal(random) : bestDeal;
    }

    private Deal createValidRandomDeal(Random random) {
        Deal candidate = createRandomDeal(random);
        for (int attempt = 1; attempt < 200 && hasThreeOfSameFamily(candidate.tableCards()); attempt++) {
            candidate = createRandomDeal(random);
        }
        return candidate;
    }

    private boolean hasThreeOfSameFamily(List<String> tableCards) {
        Map<Integer, Integer> counts = new HashMap<>();
        for (String card : tableCards == null ? List.<String>of() : tableCards) {
            Integer month = AiCardCatalog.monthFromId(card);
            if (month != null && counts.merge(month, 1, Integer::sum) >= 3) {
                return true;
            }
        }
        return false;
    }

    private Deal createRandomDeal(Random random) {
        List<String> deck = new ArrayList<>(FULL_DECK);
        Collections.shuffle(deck, random);

        List<String> userHand = new ArrayList<>(deck.subList(0, 8));
        List<String> opponentHand = new ArrayList<>(deck.subList(8, 16));
        List<String> tableCards = new ArrayList<>(deck.subList(16, 24));
        List<String> drawPile = new ArrayList<>(deck.subList(24, deck.size()));

        return new Deal(userHand, opponentHand, tableCards, drawPile);
    }

    private int dealBalanceDiff(Deal deal) {
        int userPotential = initialPotentialScore(deal.userHand(), deal.tableCards());
        int opponentPotential = initialPotentialScore(deal.opponentHand(), deal.tableCards());
        return Math.abs(userPotential - opponentPotential);
    }

    private int initialPotentialScore(List<String> hand, List<String> tableCards) {
        int score = hand.stream().mapToInt(this::cardValue).sum();
        score += comboPotentialScore(hand);
        score += initialCapturePotentialScore(hand, tableCards);
        score += monthDiversityScore(hand);
        return score;
    }

    private int initialCapturePotentialScore(List<String> hand, List<String> tableCards) {
        int score = 0;
        for (String card : hand) {
            List<String> matches = findMatchingCards(tableCards, card, true);
            if (!matches.isEmpty()) {
                int bestTableValue = matches.stream().mapToInt(this::cardValue).max().orElse(0);
                score += 18 + cardValue(card) + bestTableValue;
            }
        }
        return score;
    }

    private int comboPotentialScore(List<String> hand) {
        Set<String> ids = new HashSet<>(hand == null ? List.of() : hand);
        int score = 0;
        score += comboProgress(ids, SHIKO, 26);
        score += comboProgress(ids, MATSU_KIRIBOZU, 16);
        score += comboProgress(ids, UME_MATSU_SAKURA, 15);
        score += comboProgress(ids, TEPO, 16);
        score += comboProgress(ids, HANAMI_IPAI, 12);
        score += comboProgress(ids, TSUKIMI_IPAI, 12);
        score += comboProgress(ids, INO_SHIKA_CHO, 20);
        score += comboProgress(ids, ACATAN, 14);
        score += comboProgress(ids, AOTAN, 14);
        score += comboProgress(ids, COSAN, 15);
        long ribbonCount = ids.stream().filter(card -> "tanzaku".equals(AiCardCatalog.typeFromId(card))).count();
        score += (int) ribbonCount * 8;
        return score;
    }

    private int comboProgress(Set<String> ids, List<String> combo, int weight) {
        long count = combo.stream().filter(ids::contains).count();
        return (int) (count * count * weight);
    }

    private int monthDiversityScore(List<String> hand) {
        Map<Integer, Integer> monthCounts = new HashMap<>();
        for (String card : hand == null ? List.<String>of() : hand) {
            Integer month = AiCardCatalog.monthFromId(card);
            if (month != null) {
                monthCounts.merge(month, 1, Integer::sum);
            }
        }
        int score = monthCounts.size() * 3;
        for (Integer count : monthCounts.values()) {
            if (count >= 2) {
                score += count * 4;
            }
        }
        return score;
    }

    private void finishByScore(GameState state) {
        state.setStatus("FINISHED");
        state.setEndTime(LocalDateTime.now());
        state.setTurnPhase("FINISHED");
        state.setPendingDrawnCard(null);
    }

    private void persistSimulation(User observer, Opponent opponent, GameState state) {
        Match match = new Match();
        match.setPlayer(observer);
        match.setOpponent(opponent);
        match.setScoreObtained(state.getScoreUser());
        match.setScoreOpponent(state.getScoreOpponent());
        match.setStartTime(state.getStartTime());
        match.setEndTime(state.getEndTime() == null ? LocalDateTime.now() : state.getEndTime());
        if (state.getScoreUser() > state.getScoreOpponent()) {
            match.setResult(MatchResult.WIN);
        } else if (state.getScoreUser() < state.getScoreOpponent()) {
            match.setResult(MatchResult.LOSS);
        } else {
            match.setResult(MatchResult.DRAW);
        }
        GameStateUtils.updateGameState(state, match);
        matchRepository.save(match);
    }

    private User resolveObserver(UUID observerUserId) {
        if (observerUserId != null) {
            return userRepository.findById(observerUserId)
                    .orElseThrow(() -> new IllegalArgumentException("Usuario observador nao encontrado."));
        }
        return userRepository.findAll().stream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Nao ha usuario cadastrado para associar as simulacoes."));
    }

    private Opponent resolveOpponent(AiAlgorithmType algorithmType) {
        return opponentRepository.findAllByAlgorithmTypeOrderByIdAsc(algorithmType).stream()
                .findFirst()
                .orElseGet(() -> opponentRepository.save(new Opponent(null, defaultOpponentName(algorithmType), algorithmType)));
    }

    private AiAlgorithmType resolveAlgorithm(String value, AiAlgorithmType fallback) {
        AiAlgorithmType resolved = value == null || value.isBlank() ? fallback : AiAlgorithmType.fromValue(value);
        if (!aiStrategyRegistry.supports(resolved)) {
            throw new IllegalArgumentException("Nenhuma strategy de IA registrada para " + resolved);
        }
        return resolved;
    }

    private List<String> findMatchingCards(List<String> tableCards, String cardId, boolean fromHand) {
        if (cardId == null || tableCards == null) {
            return List.of();
        }
        return tableCards.stream()
                .filter(Objects::nonNull)
                .filter(tableCard -> fromHand
                        ? AiRuleEvaluator.canMatchFromHand(cardId, tableCard)
                        : AiRuleEvaluator.canMatchFromDeck(cardId, tableCard))
                .toList();
    }

    private String findBestMatchingCard(List<String> tableCards, String cardId, boolean fromHand) {
        return findMatchingCards(tableCards, cardId, fromHand).stream()
                .max(java.util.Comparator.comparingInt(this::cardValue))
                .orElse(null);
    }

    int computeScore(List<String> capturedCards) {
        List<String> safeCards = capturedCards == null ? List.of() : capturedCards.stream().filter(Objects::nonNull).toList();
        Set<String> ids = new HashSet<>(safeCards);
        Map<Integer, Integer> monthCounts = new HashMap<>();
        int score = safeCards.stream().mapToInt(this::cardValue).sum();

        for (String card : safeCards) {
            Integer month = AiCardCatalog.monthFromId(card);
            if (month != null) {
                monthCounts.merge(month, 1, Integer::sum);
            }
        }

        for (Map.Entry<Integer, Integer> entry : monthCounts.entrySet()) {
            if (entry.getValue() >= 4) {
                if (Objects.equals(entry.getKey(), AiRuleEvaluator.NIZORO_MONTH)) {
                    score += 200;
                } else if (AiRuleEvaluator.SCORING_FAMILY_MONTHS.contains(entry.getKey())) {
                    score += 50;
                }
            }
        }

        score += hasAll(ids, SHIKO) ? 600 : 0;
        score += safeCards.stream().filter(card -> "tanzaku".equals(AiCardCatalog.typeFromId(card))).count() >= 7 ? 600 : 0;
        score += hasAll(ids, MATSU_KIRIBOZU) ? 150 : 0;
        score += hasAll(ids, INO_SHIKA_CHO) ? 300 : 0;
        score += hasAll(ids, UME_MATSU_SAKURA) ? 150 : 0;
        score += hasAll(ids, TEPO) ? 100 : 0;
        score += hasAll(ids, HANAMI_IPAI) ? 100 : 0;
        score += hasAll(ids, TSUKIMI_IPAI) ? 100 : 0;
        score += hasAll(ids, AOTAN) ? 100 : 0;
        score += hasAll(ids, ACATAN) ? 100 : 0;
        score += hasAll(ids, COSAN) ? 150 : 0;
        return score;
    }

    private int cardValue(String cardId) {
        return AiRuleEvaluator.cardValue(cardId);
    }

    private boolean hasSpecialVictory(List<String> capturedCards) {
        Set<String> ids = new HashSet<>(capturedCards == null ? List.of() : capturedCards);
        long ribbonCount = ids.stream().filter(card -> "tanzaku".equals(AiCardCatalog.typeFromId(card))).count();
        return hasAll(ids, SHIKO) || ribbonCount >= 7;
    }

    private boolean hasAll(Set<String> ids, List<String> requiredIds) {
        return ids.containsAll(requiredIds);
    }

    private boolean isFinished(GameState state) {
        return state == null || "FINISHED".equalsIgnoreCase(state.getStatus());
    }

    private boolean handsAreEmpty(GameState state) {
        return state != null
                && (state.getUserHand() == null || state.getUserHand().isEmpty())
                && (state.getOpponentHand() == null || state.getOpponentHand().isEmpty());
    }

    private boolean actorStillHasCard(GameState state, int actorIndex, String cardId) {
        List<String> hand = actorIndex == 0 ? state.getUserHand() : state.getOpponentHand();
        return hand != null && hand.contains(cardId);
    }

    private int clamp(Integer value, int fallback, int min, int max) {
        int resolved = value == null ? fallback : value;
        return Math.max(min, Math.min(max, resolved));
    }

    private List<String> mutable(List<String> values) {
        return values == null ? new ArrayList<>() : new ArrayList<>(values);
    }

    private List<Move> mutableMoves(List<Move> values) {
        return values == null ? new ArrayList<>() : new ArrayList<>(values);
    }

    private String defaultOpponentName(AiAlgorithmType algorithmType) {
        return switch (algorithmType) {
            case GREEDY_PLAYER -> "Sim Greedy";
            case DEFENSIVE_GREEDY_PLAYER -> "Sim Defensive Greedy";
            case SHIKO_GREEDY_PLAYER -> "Sim Shiko Greedy";
            case NANATAN_GREEDY_PLAYER -> "Sim Nanatan Greedy";
            case SHIKO_NANATAN_GREEDY_PLAYER -> "Sim Shiko-Nanatan Greedy";
            case ADAPTIVE_GREEDY_PLAYER -> "Sim Adaptive Greedy";
            case EXPECTI_MINIMAX_PLAYER -> "Sim Expecti";
            case YAKU_EXPECTI_MINIMAX_PLAYER -> "Sim Yaku Expecti";
            case MCTS_PLAYER -> "Sim MCTS";
            case IS_MCTS_PLAYER -> "Sim IS-MCTS";
            case RANDOM_PLAYER -> "Sim Random";
        };
    }

    private record SingleSimulationResult(int playerOneScore, int playerTwoScore, GameState state, String terminationReason) {
    }

    private static class Aggregate {
        private final AiAlgorithmType playerOneType;
        private final AiAlgorithmType playerTwoType;
        private int completedMatches;
        private long playerOneWins;
        private long playerTwoWins;
        private long draws;
        private int playerOneScoreSum;
        private int playerTwoScoreSum;
        private Integer playerOneBestScore;
        private Integer playerTwoBestScore;
        private final Map<String, Long> terminationReasons = new HashMap<>();

        private Aggregate(AiAlgorithmType playerOneType, AiAlgorithmType playerTwoType) {
            this.playerOneType = playerOneType;
            this.playerTwoType = playerTwoType;
        }

        private void add(SingleSimulationResult result) {
            completedMatches++;
            playerOneScoreSum += result.playerOneScore();
            playerTwoScoreSum += result.playerTwoScore();
            playerOneBestScore = playerOneBestScore == null ? result.playerOneScore() : Math.max(playerOneBestScore, result.playerOneScore());
            playerTwoBestScore = playerTwoBestScore == null ? result.playerTwoScore() : Math.max(playerTwoBestScore, result.playerTwoScore());
            terminationReasons.merge(result.terminationReason(), 1L, Long::sum);

            if (result.playerOneScore() > result.playerTwoScore()) {
                playerOneWins++;
            } else if (result.playerOneScore() < result.playerTwoScore()) {
                playerTwoWins++;
            } else {
                draws++;
            }
        }

        private AiSimulationResponseDTO toResponse(int totalMatches, int maxTurns, boolean counterbalancedSeats, boolean balancedDeals, boolean persistedMatches, long dealSeed, long elapsedMillis) {
            double p1Average = completedMatches == 0 ? 0 : (double) playerOneScoreSum / completedMatches;
            double p2Average = completedMatches == 0 ? 0 : (double) playerTwoScoreSum / completedMatches;
            AiSimulationPlayerStatsDTO p1 = new AiSimulationPlayerStatsDTO(
                    playerOneType.getPersistentValue(),
                    playerOneWins,
                    playerTwoWins,
                    draws,
                    rate(playerOneWins, completedMatches),
                    p1Average,
                    Optional.ofNullable(playerOneBestScore).orElse(0)
            );
            AiSimulationPlayerStatsDTO p2 = new AiSimulationPlayerStatsDTO(
                    playerTwoType.getPersistentValue(),
                    playerTwoWins,
                    playerOneWins,
                    draws,
                    rate(playerTwoWins, completedMatches),
                    p2Average,
                    Optional.ofNullable(playerTwoBestScore).orElse(0)
            );
            return new AiSimulationResponseDTO(
                    totalMatches,
                    completedMatches,
                    maxTurns,
                    counterbalancedSeats,
                    balancedDeals,
                    persistedMatches,
                    dealSeed,
                    Map.copyOf(terminationReasons),
                    p1,
                    p2,
                    p1Average - p2Average,
                    elapsedMillis
            );
        }

        private double rate(long wins, int total) {
            if (total == 0) {
                return 0;
            }
            return Math.round((wins * 10000.0) / total) / 100.0;
        }
    }

    private record Deal(List<String> userHand, List<String> opponentHand, List<String> tableCards, List<String> drawPile) {
    }
}
