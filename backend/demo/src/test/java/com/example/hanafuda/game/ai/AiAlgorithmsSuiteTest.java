package com.example.hanafuda.game.ai;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.game.ai.algorithm.*;
import com.example.hanafuda.game.ai.impl.*;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiAlgorithmsSuiteTest {

    @Test
    void allTenDistinctStrategiesReturnValidDecisions() {
        List<AiMoveStrategy> strategies = List.of(
                new GreedyPlayerStrategy(new GreedyAiAlgorithm()),
                new DefensiveGreedyPlayerStrategy(new DefensiveGreedyAiAlgorithm()),
                new ShikoGreedyPlayerStrategy(new ShikoGreedyAiAlgorithm()),
                new NanatanGreedyPlayerStrategy(new NanatanGreedyAiAlgorithm()),
                new ShikoNanatanGreedyPlayerStrategy(new ShikoNanatanGreedyAiAlgorithm()),
                new AdaptiveGreedyPlayerStrategy(new AdaptiveGreedyAiAlgorithm()),
                new ExpectiMinimaxPlayerStrategy(new ExpectiMinimaxAiAlgorithm()),
                new YakuExpectiMinimaxPlayerStrategy(new YakuExpectiMinimaxAiAlgorithm()),
                new MctsPlayerStrategy(new MctsAiAlgorithm()),
                new IsMctsPlayerStrategy(new IsMctsAiAlgorithm())
        );

        AiStrategyRegistry registry = new AiStrategyRegistry(strategies);
        assertEquals(10, strategies.stream().map(AiMoveStrategy::getAlgorithmType).distinct().count());

        AiGameStateView state = new AiGameStateView(
                List.of(card("jan-ko", 1, "hikari"), card("feb-tan", 2, "tanzaku"), card("apr-kasu-1", 4, "kasu")),
                List.of(card("jan-kasu-1", 1, "kasu"), card("feb-kasu-1", 2, "kasu"), card("mar-ko", 3, "hikari")),
                List.of(card("aug-ko", 8, "hikari")),
                List.of(card("mar-tan", 3, "tanzaku"), card("jun-tan", 6, "tanzaku")),
                "PLAY",
                "ADVANCED",
                false,
                20
        );
        AiMoveContext context = new AiMoveContext(state);

        for (AiMoveStrategy strategy : strategies) {
            AiAlgorithmType type = strategy.getAlgorithmType();
            assertTrue(registry.supports(type));
            AiMoveDecision decision = AiRandom.withSeed(42L, () -> registry.getRequiredStrategy(type).decide(context));
            assertEquals(AiDecisionStatus.SUCCESS, decision.status(), "Failed for " + type);
            assertNotNull(decision.move(), "Null move for " + type);
            assertNotNull(decision.move().getCardPlayed(), "Null cardPlayed for " + type);
            assertNotNull(decision.trace(), "Null trace for " + type);
        }
    }

    private AiCardDTO card(String id, int month, String type) {
        return new AiCardDTO(id, id, month, type, AiCardCatalog.tagsForId(id));
    }
}
