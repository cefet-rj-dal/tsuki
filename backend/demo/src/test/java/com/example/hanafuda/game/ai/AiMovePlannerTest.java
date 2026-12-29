package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.dto.AiCardDTO;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiMovePlannerTest {

    @Test
    void doesNotAllowDiscardingACardThatMatchesTable() {
        AiCardDTO matchingCard = card("jan-kasu-1", 1, "kasu");
        AiCardDTO unmatchedCard = card("feb-kasu-1", 2, "kasu");
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(
                List.of(matchingCard, unmatchedCard),
                List.of(card("jan-tan", 1, "tanzaku")),
                List.of(),
                false,
                true);

        long unmatchedNonCaptureMoves = moves.stream()
                .filter(move -> "feb-kasu-1".equals(move.playedCard().id()))
                .filter(move -> move.takenCard() == null)
                .count();
        boolean matchingCardHasDiscard = moves.stream()
                .anyMatch(move -> "jan-kasu-1".equals(move.playedCard().id()) && move.takenCard() == null);

        assertEquals(1, unmatchedNonCaptureMoves);
        assertFalse(matchingCardHasDiscard);
        assertEquals(2, moves.size());
        assertTrue(moves.stream().anyMatch(move -> move.takenCard() != null));
    }

    @Test
    void mandatoryCaptureExcludesNonCaptureMovesWhenCaptureExists() {
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(
                List.of(card("jan-kasu-1", 1, "kasu"), card("feb-kasu-1", 2, "kasu")),
                List.of(card("jan-tan", 1, "tanzaku")),
                List.of(),
                true,
                true);

        assertEquals(1, moves.size());
        assertTrue(moves.get(0).takenCard() != null);
    }

    @Test
    void bogeymanFromHandCapturesValuableTableCardsButNotKasuOfOtherMonths() {
        AiCardDTO bogeyman = card("nov-ko", 11, "hikari");
        AiCardDTO janKo = card("jan-ko", 1, "hikari");
        AiCardDTO febKasu = card("feb-kasu-1", 2, "kasu");

        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(
                List.of(bogeyman),
                List.of(janKo, febKasu),
                List.of(),
                false,
                true);

        assertEquals(1, moves.size());
        assertEquals("nov-ko", moves.get(0).playedCard().id());
        assertEquals("jan-ko", moves.get(0).takenCard().id());
    }

    private AiCardDTO card(String id, int month, String type) {
        return new AiCardDTO(id, id, month, type, List.of());
    }
}
