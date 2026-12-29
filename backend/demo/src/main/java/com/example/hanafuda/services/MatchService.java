package com.example.hanafuda.services;

import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.example.hanafuda.domain.dto.MatchResponseDTO;
import com.example.hanafuda.domain.dto.GameStateDTO;
import com.example.hanafuda.domain.dto.AiGameStateDTO;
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
import com.example.hanafuda.game.ai.AiGameStateView;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.AiRuleEvaluator;
import com.example.hanafuda.game.ai.AiStrategyRegistry;
import com.example.hanafuda.game.utils.GameStateUtils;
import com.example.hanafuda.services.utils.MatchMapper;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import jakarta.transaction.Transactional;
import java.time.LocalDateTime;

@Service
@Transactional
// MatchService é responsável por gerenciar as partidas do jogo Hanafuda.
// Inclui métodos para iniciar, finalizar, atualizar o estado da partida,
// calcular pontuações e expor dados em DTOs.
public class MatchService {

    private static final Logger logger = LoggerFactory.getLogger(MatchService.class);

    private static final List<String> FIXED_USER_HAND = List.of(
            "jan-ko", "feb-tan", "apr-tane", "may-kasu-1",
            "jun-tan", "jul-kasu-1", "oct-tane", "dec-kasu-1"
    );

    private static final List<String> FIXED_OPPONENT_HAND = List.of(
            "mar-ko", "jan-tan", "may-tane", "jun-kasu-1",
            "sep-tan", "oct-kasu-1", "dec-tane", "feb-kasu-1"
    );

    private static final List<String> FIXED_TABLE_CARDS = List.of(
            "jan-kasu-1", "mar-kasu-1", "apr-kasu-1", "may-tan",
            "jun-tane", "oct-tan", "sep-kasu-1", "nov-kasu"
    );

    private static final List<String> FIXED_DRAW_PILE = List.of(
            "dec-ko", "aug-ko", "feb-tane", "nov-ko",
            "mar-tan", "jul-tane", "apr-tan", "aug-tane",
            "jul-tan", "jan-kasu-2", "sep-tane", "feb-kasu-2",
            "nov-tane", "mar-kasu-2", "nov-tan", "apr-kasu-2",
            "may-kasu-2", "jul-kasu-2", "jun-kasu-2", "aug-kasu-1",
            "sep-kasu-2", "aug-kasu-2", "oct-kasu-2", "dec-kasu-2"
    );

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

    private static final int BALANCED_DEAL_ATTEMPTS = 400;
    private static final int BALANCED_DEAL_TARGET_DIFF = 18;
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

    private final Map<UUID, String> lastOyaByUser = new ConcurrentHashMap<>();
    private final Random oyaRandom = new Random();

    private final MatchRepository matchRepository; 
    private final UserRepository userRepository;
    private final OpponentRepository opponentRepository;
    private final ScoreService scoreService;
    private final AiStrategyRegistry aiStrategyRegistry;

    public MatchService(MatchRepository matchRepository, UserRepository userRepository, OpponentRepository opponentRepository, ScoreService scoreService, AiStrategyRegistry aiStrategyRegistry) {
        this.matchRepository = matchRepository;
        this.userRepository = userRepository;
        this.opponentRepository = opponentRepository;
        this.scoreService = scoreService;
        this.aiStrategyRegistry = aiStrategyRegistry;
    }

    // iniciar uma nova partida
    public MatchResponseDTO startMatch(UUID userId, Integer opponentId) {
        return startMatch(userId, opponentId, null);
    }

    public MatchResponseDTO startMatch(UUID userId, Integer opponentId, String algorithmType) {
        return startMatch(userId, opponentId, algorithmType, null);
    }

    public MatchResponseDTO startMatch(UUID userId, Integer opponentId, String algorithmType, String opponentName) {
        return startMatch(userId, opponentId, algorithmType, opponentName, null);
    }

    public MatchResponseDTO startMatch(UUID userId, Integer opponentId, String algorithmType, String opponentName, Boolean balancedDeals) {

        User player = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Usuário não encontrado"));

        Opponent opponent = resolveOpponent(opponentId, algorithmType, opponentName);

        if (!aiStrategyRegistry.supports(opponent.getAlgorithmType())) {
            throw new IllegalStateException("Nenhuma strategy de IA foi registrada para " + opponent.getAlgorithmType());
        }

        InitialDeal initialDeal = createInitialDeal(balancedDeals);
        String startingTurn = balancedDeals == null ? "PLAYER" : determineOya(userId);

        GameState state = GameState.builder()
                .userHand(initialDeal.userHand())
                .opponentHand(initialDeal.opponentHand())
                .tableCards(initialDeal.tableCards())
                .drawPile(initialDeal.drawPile())
                .userCapturedCards(List.of())
                .opponentCapturedCards(List.of())
                .moves(List.of())
                .currentTurn(startingTurn)
                .turnPhase("PLAY")
                .gameMode(opponent.getAlgorithmType() == null ? "ADVANCED" : "ADVANCED")
                .captureRequired(Boolean.FALSE)
                .turnIndex(0)
                .scoreUser(0)
                .scoreOpponent(0)
                .status("IN_PROGRESS")
                .startTime(LocalDateTime.now())
                .build();

        Match match = new Match();
        match.setPlayer(player);
        match.setOpponent(opponent);
        match.setScoreObtained(0);
        match.setScoreOpponent(0);
        match.setStartTime(state.getStartTime());
        match.setResult(MatchResult.DRAW);

        GameStateUtils.updateGameState(state, match);

        return MatchMapper.toDTO(matchRepository.save(match));
    }

    public AiGameStateDTO getAiGameState(Integer matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Partida não encontrada"));

        GameState state = new GameStateUtils().getGameStateObject(match);
        if (state == null) {
            throw new IllegalArgumentException("Estado do jogo não encontrado");
        }

        boolean opponentTurn = GameStateUtils.isOpponentTurn(state);
        AiGameStateView view = opponentTurn
                ? AiGameStateView.fromOpponentPerspective(state)
                : AiGameStateView.fromUserPerspective(state);

        return new AiGameStateDTO(
                match.getMatchId(),
                match.getOpponent().getId(),
                match.getOpponent().getName(),
                match.getOpponent().getAlgorithmType(),
                state.getCurrentTurn(),
                state.getTurnIndex(),
                view.hand(),
                view.tableCards(),
                view.capturedCards(),
                view.turnPhase(),
                view.gameMode(),
                view.captureRequired(),
                view.drawPileSize()
        );
    }

    public AiMoveDecision decideAiMove(Integer matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Partida não encontrada"));

        GameState state = new GameStateUtils().getGameStateObject(match);
        if (state == null) {
            return AiMoveDecision.error("Estado do jogo não encontrado");
        }

        if (!GameStateUtils.isOpponentTurn(state)) {
            return AiMoveDecision.noMove("A IA só pode decidir quando for a vez do oponente.");
        }

        int turnIndex = state.getTurnIndex();
        AiMoveContext context = AiMoveContext.fromOpponentPerspective(match, state, turnIndex);
        return aiStrategyRegistry.getRequiredStrategy(match.getOpponent().getAlgorithmType()).decide(context);
    }

    public GameStateDTO getMatchState(Integer matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Partida não encontrada"));

        GameState state = new GameStateUtils().getGameStateObject(match);
        if (state == null) {
            throw new IllegalArgumentException("Estado do jogo não encontrado");
        }

        return MatchMapper.toDTO(state);
    }

    public GameStateDTO syncMatchState(Integer matchId, GameStateDTO dto) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Partida não encontrada"));

        GameState state = MatchMapper.fromDTO(dto);
        if (state == null) {
            throw new IllegalArgumentException("Estado do jogo inválido");
        }

        GameStateUtils.updateGameState(state, match);
        match.setStartTime(state.getStartTime() == null ? match.getStartTime() : state.getStartTime());
        if (!"FINISHED".equalsIgnoreCase(state.getStatus())) {
            match.setEndTime(state.getEndTime());
        }
        match.setScoreObtained(state.getScoreUser());
        match.setScoreOpponent(state.getScoreOpponent());
        matchRepository.save(match);

        return MatchMapper.toDTO(state);
    }

    public boolean isMatchOwner(Integer matchId, UUID userId) {
        if (matchId == null || userId == null) {
            return false;
        }
        return matchRepository.findById(matchId)
                .map(match -> match.getPlayer() != null && userId.equals(match.getPlayer().getUserId()))
                .orElse(false);
    }

    // obter partida pelo ID
    public MatchResponseDTO getMatch(Integer matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Partida não encontrada"));
        return MatchMapper.toDTO(match);
    }

    // obter todas as partidas
    public List<MatchResponseDTO> getAllMatches() {
        List<Match> matches = matchRepository.findAll();
        return MatchMapper.toDTOList(matches);
    }

    // obter todas as partidas de um usuário
    public List<MatchResponseDTO> getMatchesByUser(UUID userId) {
        return getPlayerHistory(userId, null);
    }

    // obter todas as partidas que o usuário venceu
    public List<MatchResponseDTO> getWonMatches(UUID userId) {
        return getPlayerHistory(userId, MatchResult.WIN);
    }

    // obter todas as partidas que o usuário empatou
    public List<MatchResponseDTO> getDrawnMatches(UUID userId) {
        return getPlayerHistory(userId, MatchResult.DRAW);
    }

    // obter todas as partidas que o usuário perdeu
    public List<MatchResponseDTO> getLostMatches(UUID userId) {
        return getPlayerHistory(userId, MatchResult.LOSS);
    }

    private List<MatchResponseDTO> getPlayerHistory(UUID userId, MatchResult result) {
        return matchRepository.findByPlayer_UserId(userId).stream()
                .filter(match -> result == null || match.getResult() == result)
                .filter(GameStateUtils::isFinishedPlayerMatch)
                .map(MatchMapper::toDTO)
                .toList();
    }

    // processar uma jogada
    public GameStateDTO playMove(Integer matchId, Move move) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Partida não encontrada"));

        GameState state = new GameStateUtils().getGameStateObject(match);

        if (state == null) {
            throw new IllegalArgumentException("Estado do jogo não encontrado");
        }

        if (state.getMoves() == null) {
            state.setMoves(new java.util.ArrayList<>());
        }
        state.getMoves().add(move);
        state.setCurrentTurn(GameStateUtils.nextTurn(state.getCurrentTurn()));
        state.setTurnIndex(state.getTurnIndex() + 1);
        state.setTurnPhase("PLAY");

        // Atualiza a pontuação
        if ("USER".equalsIgnoreCase(move.getPlayer()) || "PLAYER".equalsIgnoreCase(move.getPlayer())) {
            state.setScoreUser(state.getScoreUser() + move.getScoreAfterMove());
        } else {
            state.setScoreOpponent(state.getScoreOpponent() + move.getScoreAfterMove());
        }

        GameStateUtils.updateGameState(state, match);
        matchRepository.save(match);

        return MatchMapper.toDTO(state);
    }

    private Opponent resolveOpponent(Integer opponentId, String algorithmType) {
        return resolveOpponent(opponentId, algorithmType, null);
    }

    private Opponent resolveOpponent(Integer opponentId, String algorithmType, String opponentName) {
        if (opponentId != null) {
            return opponentRepository.findById(opponentId)
                    .orElseGet(() -> {
                        logger.warn("Opponent id {} not found, falling back to algorithmType/default opponent.", opponentId);
                        return resolveOpponentByNameAlgorithmOrDefault(opponentName, algorithmType);
                    });
        }

        if (opponentName != null && !opponentName.isBlank()) {
            return resolveOpponentByNameAlgorithmOrDefault(opponentName, algorithmType);
        }

        if (algorithmType != null && !algorithmType.isBlank()) {
            return resolveOpponentByAlgorithmOrDefault(algorithmType);
        }

        return opponentRepository.findAll().stream()
                .findFirst()
                .orElseGet(() -> opponentRepository.save(new Opponent(null, "Bot Default", AiAlgorithmType.RANDOM_PLAYER)));
    }

    private Opponent resolveOpponentByAlgorithmOrDefault(String algorithmType) {
        AiAlgorithmType resolvedType = AiAlgorithmType.fromValue(algorithmType);
        List<Opponent> opponents = opponentRepository.findAllByAlgorithmTypeOrderByIdAsc(resolvedType);
        if (!opponents.isEmpty()) {
            return opponents.get(0);
        }

        String fallbackName = defaultOpponentName(resolvedType);
        logger.warn("No opponent found for {}, creating fallback opponent {}.", resolvedType, fallbackName);
        return opponentRepository.save(new Opponent(null, fallbackName, resolvedType));
    }

    private Opponent resolveOpponentByNameAlgorithmOrDefault(String opponentName, String algorithmType) {
        AiAlgorithmType resolvedType = AiAlgorithmType.fromValue(algorithmType);
        String normalizedName = opponentName == null ? "" : opponentName.trim();

        if (normalizedName.isBlank()) {
            return resolveOpponentByAlgorithmOrDefault(algorithmType);
        }

        Opponent existing = opponentRepository.findByName(normalizedName);
        if (existing != null) {
            if (existing.getAlgorithmType() != resolvedType) {
                existing.setAlgorithmType(resolvedType);
                return opponentRepository.save(existing);
            }
            return existing;
        }

        return opponentRepository.save(new Opponent(null, normalizedName, resolvedType));
    }

    private String defaultOpponentName(AiAlgorithmType algorithmType) {
        return switch (algorithmType) {
            case GREEDY_PLAYER -> "Bot Greedy";
            case DEFENSIVE_GREEDY_PLAYER -> "Bot Defensive Greedy";
            case SHIKO_GREEDY_PLAYER -> "Bot Shiko Greedy";
            case NANATAN_GREEDY_PLAYER -> "Bot Nanatan Greedy";
            case SHIKO_NANATAN_GREEDY_PLAYER -> "Bot Shiko-Nanatan Greedy";
            case ADAPTIVE_GREEDY_PLAYER -> "Bot Adaptive Greedy";
            case EXPECTI_MINIMAX_PLAYER -> "Bot Expecti";
            case YAKU_EXPECTI_MINIMAX_PLAYER -> "Bot Yaku Expecti";
            case MCTS_PLAYER -> "Bot MCTS";
            case IS_MCTS_PLAYER -> "Bot IS-MCTS";
            case RANDOM_PLAYER -> "Bot Random";
        };
    }

    private String determineOya(UUID userId) {
        return lastOyaByUser.compute(userId, (key, previous) -> {
            if (previous == null) {
                return oyaRandom.nextBoolean() ? "PLAYER" : "CPU";
            }
            return "PLAYER".equals(previous) ? "CPU" : "PLAYER";
        });
    }

    private InitialDeal createInitialDeal(Boolean balancedDeals) {
        if (balancedDeals == null) {
            return new InitialDeal(FIXED_USER_HAND, FIXED_OPPONENT_HAND, FIXED_TABLE_CARDS, FIXED_DRAW_PILE);
        }
        return Boolean.TRUE.equals(balancedDeals) ? createBalancedDeal() : createValidRandomDeal(new Random());
    }

    private InitialDeal createBalancedDeal() {
        Random random = new Random();
        InitialDeal bestDeal = null;
        int bestDiff = Integer.MAX_VALUE;

        for (int attempt = 0; attempt < BALANCED_DEAL_ATTEMPTS; attempt++) {
            InitialDeal candidate = createRandomDeal(random);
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

    private InitialDeal createValidRandomDeal(Random random) {
        InitialDeal candidate = createRandomDeal(random);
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

    private InitialDeal createRandomDeal(Random random) {
        List<String> deck = new ArrayList<>(FULL_DECK);
        Collections.shuffle(deck, random);
        return new InitialDeal(
                new ArrayList<>(deck.subList(0, 8)),
                new ArrayList<>(deck.subList(8, 16)),
                new ArrayList<>(deck.subList(16, 24)),
                new ArrayList<>(deck.subList(24, deck.size()))
        );
    }

    private int dealBalanceDiff(InitialDeal deal) {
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
            List<String> matches = findMatchingCards(tableCards, card);
            if (!matches.isEmpty()) {
                int bestTableValue = matches.stream().mapToInt(this::cardValue).max().orElse(0);
                score += 18 + cardValue(card) + bestTableValue;
            }
        }
        return score;
    }

    private List<String> findMatchingCards(List<String> tableCards, String cardId) {
        Integer month = AiCardCatalog.monthFromId(cardId);
        if (month == null || tableCards == null) {
            return List.of();
        }
        return tableCards.stream()
                .filter(Objects::nonNull)
                .filter(tableCard -> Objects.equals(month, AiCardCatalog.monthFromId(tableCard)))
                .toList();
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

    private int cardValue(String cardId) {
        return AiRuleEvaluator.cardValue(cardId);
    }

    // finalizar partida
    public MatchResponseDTO finishMatch(Integer matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Partida não encontrada"));

        boolean alreadyClosed = match.getEndTime() != null;
        GameState state = new GameStateUtils().getGameStateObject(match);
        if (state != null) {
            state.setStatus("FINISHED");
            state.setEndTime(LocalDateTime.now());
            GameStateUtils.updateGameState(state, match);

            // calcula quem ganhou
            if (state.getScoreUser() > state.getScoreOpponent()) {
                match.setResult(MatchResult.WIN);
            } else if (state.getScoreUser() < state.getScoreOpponent()) {
                match.setResult(MatchResult.LOSS);
            } else {
                match.setResult(MatchResult.DRAW);
            }

            match.setScoreObtained(state.getScoreUser());
            match.setScoreOpponent(state.getScoreOpponent());

            // Partidas IA vs IA contam para analytics, mas nao alteram ranking do observador.
            if (!alreadyClosed && !GameStateUtils.isAiVsAi(state)) {
                scoreService.updateScore(match.getPlayer().getUserId(), match.getScoreObtained());
            }
        }

        match.setEndTime(LocalDateTime.now());
        matchRepository.save(match);

        return MatchMapper.toDTO(match);
    }

    private record InitialDeal(List<String> userHand, List<String> opponentHand, List<String> tableCards, List<String> drawPile) {
    }
}
