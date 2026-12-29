package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.game.ai.algorithm.GreedyAiAlgorithm;
import com.example.hanafuda.game.ai.algorithm.RandomAiAlgorithm;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class AiDecisionTraceExampleTest {

    @Test
    void exposesComparableTracesForTheSameVisibleState() {
        AiGameStateView state = new AiGameStateView(
                List.of(card("jan-ko", 1, "hikari"), card("feb-tane", 2, "tane"), card("mar-kasu-1", 3, "kasu")),
                List.of(card("jan-kasu-1", 1, "kasu"), card("feb-kasu-1", 2, "kasu"), card("apr-kasu-1", 4, "kasu")),
                List.of(),
                "PLAY",
                "ADVANCED",
                false,
                24);
        AiMoveContext context = new AiMoveContext(state);

        AiAlgorithmResult random = new RandomAiAlgorithm().analyze(context);
        AiAlgorithmResult greedy = new GreedyAiAlgorithm().analyze(context);

        assertNotNull(random.candidate());
        assertNotNull(greedy.candidate());
        assertFalse(random.trace().steps().isEmpty());
        assertFalse(greedy.trace().steps().isEmpty());

        System.out.printf("TRACE Random: %s -> %s | alternativas=%d%n",
                random.candidate().playedCard().id(), takenId(random.candidate()), random.trace().steps().size());
        System.out.printf("TRACE Greedy: %s -> %s | score=%d | alternativas=%d%n",
                greedy.candidate().playedCard().id(), takenId(greedy.candidate()), greedy.candidate().score(), greedy.trace().steps().size());
    }

    private String takenId(AiMoveCandidate candidate) {
        return candidate.takenCard() == null ? "mesa" : candidate.takenCard().id();
    }

    private AiCardDTO card(String id, int month, String type) {
        return new AiCardDTO(id, id, month, type, List.of());
    }
}
