package com.example.hanafuda.game.ai;

import java.util.List;
import java.util.Locale;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.domain.dto.AiMoveRequestDTO;
import com.example.hanafuda.game.GameState;

public record AiGameStateView(
        List<AiCardDTO> hand,
        List<AiCardDTO> tableCards,
        List<AiCardDTO> capturedCards,
        List<AiCardDTO> opponentCapturedCards,
        String turnPhase,
        String gameMode,
        Boolean captureRequired,
        Integer drawPileSize
) {

    public AiGameStateView(
            List<AiCardDTO> hand,
            List<AiCardDTO> tableCards,
            List<AiCardDTO> capturedCards,
            String turnPhase,
            String gameMode,
            Boolean captureRequired,
            Integer drawPileSize
    ) {
        this(hand, tableCards, capturedCards, List.of(), turnPhase, gameMode, captureRequired, drawPileSize);
    }

    public static AiGameStateView fromRequest(AiMoveRequestDTO request) {
        if (request == null) {
            return new AiGameStateView(List.of(), List.of(), List.of(), List.of(), "PLAY", "ADVANCED", Boolean.FALSE, 0);
        }
        return new AiGameStateView(
                copyOf(request.hand()),
                copyOf(request.tableCards()),
                copyOf(request.capturedCards()),
                copyOf(request.opponentCapturedCards()),
                request.turnPhase() == null || request.turnPhase().isBlank() ? "PLAY" : request.turnPhase().trim().toUpperCase(),
                request.gameMode() == null || request.gameMode().isBlank() ? "ADVANCED" : request.gameMode().trim().toUpperCase(),
                request.captureRequired() == null ? Boolean.FALSE : request.captureRequired(),
                request.drawPileSize() == null ? 0 : Math.max(0, request.drawPileSize()));
    }

    public static AiGameStateView fromUserPerspective(GameState state) {
        return new AiGameStateView(
                cardsFromStrings(state == null ? null : state.getUserHand()),
                cardsFromStrings(state == null ? null : state.getTableCards()),
                cardsFromStrings(state == null ? null : state.getUserCapturedCards()),
                cardsFromStrings(state == null ? null : state.getOpponentCapturedCards()),
                safeUpper(state == null ? null : state.getTurnPhase(), "PLAY"),
                safeUpper(state == null ? null : state.getGameMode(), "ADVANCED"),
                state != null && Boolean.TRUE.equals(state.getCaptureRequired()),
                state == null || state.getDrawPile() == null ? 0 : state.getDrawPile().size());
    }

    public static AiGameStateView fromOpponentPerspective(GameState state) {
        return new AiGameStateView(
                cardsFromStrings(state == null ? null : state.getOpponentHand()),
                cardsFromStrings(state == null ? null : state.getTableCards()),
                cardsFromStrings(state == null ? null : state.getOpponentCapturedCards()),
                cardsFromStrings(state == null ? null : state.getUserCapturedCards()),
                safeUpper(state == null ? null : state.getTurnPhase(), "PLAY"),
                safeUpper(state == null ? null : state.getGameMode(), "ADVANCED"),
                state != null && Boolean.TRUE.equals(state.getCaptureRequired()),
                state == null || state.getDrawPile() == null ? 0 : state.getDrawPile().size());
    }

    private static List<AiCardDTO> cardsFromStrings(List<String> cards) {
        if (cards == null || cards.isEmpty()) {
            return List.of();
        }

        return cards.stream()
                .filter(card -> card != null && !card.isBlank())
                .map(AiGameStateView::cardFromRaw)
                .toList();
    }

    public static AiCardDTO cardFromRaw(String raw) {
        String id = raw.trim();
        String lower = id.toLowerCase(Locale.ROOT);
        Integer month = AiCardCatalog.monthFromId(lower);
        String type = AiCardCatalog.typeFromId(lower);
        List<String> tags = AiCardCatalog.tagsForId(lower);
        String name = AiCardCatalog.nameForId(lower).orElse(id);
        return new AiCardDTO(id, name, month, type, tags);
    }

    private static List<AiCardDTO> copyOf(List<AiCardDTO> cards) {
        return cards == null ? List.of() : List.copyOf(cards);
    }

    private static String safeUpper(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim().toUpperCase(Locale.ROOT);
    }
}
