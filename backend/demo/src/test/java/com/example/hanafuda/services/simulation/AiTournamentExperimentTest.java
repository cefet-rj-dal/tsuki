package com.example.hanafuda.services.simulation;

import com.example.hanafuda.domain.dto.AiSimulationRequestDTO;
import com.example.hanafuda.game.ai.AiStrategyRegistry;
import com.example.hanafuda.game.ai.algorithm.*;
import com.example.hanafuda.game.ai.impl.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Explicitly enabled experiment; never connects to a database. */
class AiTournamentExperimentTest {
    @Test
    @EnabledIfSystemProperty(named = "tsuki.tournament", matches = "true")
    void runsAllPairsWithBothDealDistributions() throws Exception {
        var registry = new AiStrategyRegistry(List.of(
                new RandomPlayerStrategy(new RandomAiAlgorithm()),
                new GreedyPlayerStrategy(new GreedyAiAlgorithm()),
                new ExpectiMinimaxPlayerStrategy(new ExpectiMinimaxAiAlgorithm()),
                new MctsPlayerStrategy(new MctsAiAlgorithm())));
        var service = new AiSimulationService(registry, null, null, null);
        String[] algorithms = {"RANDOM_PLAYER", "GREEDY_PLAYER", "EXPECTI_MINIMAX_PLAYER", "MCTS_PLAYER"};
        Path output = Path.of(System.getProperty("tsuki.tournament.output", "target/tournament-20261129"));
        Files.createDirectories(output);
        var mapper = new ObjectMapper().writerWithDefaultPrettyPrinter();
        mapper.writeValue(output.resolve("environment.json").toFile(), Map.of(
                "startedAt", Instant.now().toString(), "javaVersion", System.getProperty("java.version"),
                "javaVendor", System.getProperty("java.vendor"), "os", System.getProperty("os.name"),
                "arch", System.getProperty("os.arch"), "availableProcessors", Runtime.getRuntime().availableProcessors(),
                "maxHeapBytes", Runtime.getRuntime().maxMemory(),
                "sourceRevision", System.getProperty("tsuki.sourceRevision", "unspecified")));
        int condition = 0;
        for (int a = 0; a < algorithms.length; a++) {
            for (int b = a + 1; b < algorithms.length; b++) {
                for (boolean balanced : new boolean[]{true, false}) {
                    condition++;
                    for (int batch = 0; batch < 5; batch++) {
                        long seed = 2026112900L + 1000L * condition + 100L * batch;
                        var request = new AiSimulationRequestDTO(algorithms[a], algorithms[b],
                                20, 24, true, balanced, false, seed);
                        var result = service.runAiVsAiSimulation(request, null);
                        assertEquals(20, result.completedMatches());
                        assertEquals(20L, result.terminationReasons().values().stream().mapToLong(Long::longValue).sum());
                        assertEquals(20L, result.playerOne().wins() + result.playerTwo().wins() + result.playerOne().draws());
                        Map<String, Object> record = new LinkedHashMap<>();
                        record.put("condition", condition);
                        record.put("batch", batch);
                        record.put("request", request);
                        record.put("response", result);
                        mapper.writeValue(output.resolve(String.format("C%02d-batch-%d.json", condition, batch)).toFile(), record);
                        System.out.printf("C%02d batch=%d %s vs %s balanced=%s wins=%d/%d draws=%d ms=%d%n",
                                condition, batch, algorithms[a], algorithms[b], balanced,
                                result.playerOne().wins(), result.playerTwo().wins(), result.playerOne().draws(), result.elapsedMillis());
                    }
                }
            }
        }
        assertEquals(12, condition);
    }
}
