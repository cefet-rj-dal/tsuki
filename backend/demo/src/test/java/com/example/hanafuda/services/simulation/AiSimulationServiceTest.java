package com.example.hanafuda.services.simulation;

import com.example.hanafuda.domain.dto.AiSimulationRequestDTO;
import com.example.hanafuda.domain.dto.AiSimulationResponseDTO;
import com.example.hanafuda.game.ai.AiStrategyRegistry;
import com.example.hanafuda.game.ai.impl.GreedyPlayerStrategy;
import com.example.hanafuda.game.ai.impl.RandomPlayerStrategy;
import com.example.hanafuda.game.ai.algorithm.GreedyAiAlgorithm;
import com.example.hanafuda.game.ai.algorithm.RandomAiAlgorithm;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AiSimulationServiceTest {

    @Test
    @EnabledIfSystemProperty(named = "tsuki.pilot", matches = "true")
    void reproducesTheDocumentedPilot() {
        AiStrategyRegistry registry = new AiStrategyRegistry(List.of(
                new RandomPlayerStrategy(new RandomAiAlgorithm()),
                new GreedyPlayerStrategy(new GreedyAiAlgorithm())));
        AiSimulationService service = new AiSimulationService(registry, null, null, null);
        AiSimulationRequestDTO request = new AiSimulationRequestDTO(
                "RANDOM_PLAYER", "GREEDY_PLAYER", 50, 24,
                true, false, false, 20261103L);

        AiSimulationResponseDTO result = service.runAiVsAiSimulation(request, null);

        assertEquals(50, result.completedMatches());
        assertEquals(46L, result.terminationReasons().get("HANDS_EXHAUSTED"));
        assertEquals(4L, result.terminationReasons().get("SPECIAL_VICTORY"));
        assertEquals(18L, result.playerOne().wins());
        assertEquals(31L, result.playerTwo().wins());
        assertEquals(1L, result.playerOne().draws());
        assertEquals(257.80, result.playerOne().averageScore(), 0.001);
        assertEquals(445.40, result.playerTwo().averageScore(), 0.001);
        assertEquals(760, result.playerOne().bestScore());
        assertEquals(1320, result.playerTwo().bestScore());
        assertEquals(-187.60, result.averageScoreDifference(), 0.001);
        System.out.println("Piloto documentado: " + result);
    }

    @Test
    void repeatsTheFullSimulationWhenTheSameSeedIsProvided() {
        AiStrategyRegistry registry = new AiStrategyRegistry(List.of(
                new RandomPlayerStrategy(new RandomAiAlgorithm()),
                new GreedyPlayerStrategy(new GreedyAiAlgorithm())));
        AiSimulationService service = new AiSimulationService(registry, null, null, null);
        AiSimulationRequestDTO request = new AiSimulationRequestDTO(
                "RANDOM_PLAYER",
                "GREEDY_PLAYER",
                12,
                24,
                true,
                true,
                false,
                90210L);

        AiSimulationResponseDTO first = service.runAiVsAiSimulation(request, null);
        AiSimulationResponseDTO second = service.runAiVsAiSimulation(request, null);

        assertEquals(90210L, first.dealSeed());
        assertEquals(12L, first.terminationReasons().values().stream().mapToLong(Long::longValue).sum());
        assertEquals(first.playerOne(), second.playerOne());
        assertEquals(first.playerTwo(), second.playerTwo());
        assertEquals(first.averageScoreDifference(), second.averageScoreDifference());
        assertEquals(first.terminationReasons(), second.terminationReasons());
    }
}
