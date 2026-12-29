package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.dto.AiCardDTO;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiMovePlannerTest {

    @Test
    void optionalCaptureDoesNotDuplicateDiscardActions() {
        AiCardDTO matchingCard = card("jan-kasu-1", 1);
        AiCardDTO unmatchedCard = card("feb-kasu-1", 2);
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(
                List.of(matchingCard, unmatchedCard),
                List.of(card("jan-tan", 1)),
                List.of(),
                false,
                true);

        long unmatchedNonCaptureMoves = moves.stream()
                .filter(move -> "feb-kasu-1".equals(move.playedCard().id()))
                .filter(move -> move.takenCard() == null)
                .count();

        assertEquals(1, unmatchedNonCaptureMoves);
        assertEquals(3, moves.size());
        assertTrue(moves.stream().anyMatch(move -> move.takenCard() != null));
    }

    @Test
    void mandatoryCaptureExcludesNonCaptureMovesWhenCaptureExists() {
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(
                List.of(card("jan-kasu-1", 1), card("feb-kasu-1", 2)),
                List.of(card("jan-tan", 1)),
                List.of(),
                true,
                true);

        assertEquals(1, moves.size());
        assertTrue(moves.get(0).takenCard() != null);
    }

    private AiCardDTO card(String id, int month) {
        return new AiCardDTO(id, id, month, "kasu", List.of());
    }
}
