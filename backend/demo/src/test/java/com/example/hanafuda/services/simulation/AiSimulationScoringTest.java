package com.example.hanafuda.services.simulation;

import com.example.hanafuda.game.ai.AiStrategyRegistry;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AiSimulationScoringTest {

    @Test
    void scoresAcatanOnceLikeTheInteractiveEngine() {
        AiSimulationService service = new AiSimulationService(new AiStrategyRegistry(List.of()), null, null, null);

        int score = service.computeScore(List.of("jan-tan", "feb-tan", "mar-tan"));

        assertEquals(130, score);
    }
}
