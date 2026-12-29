package com.example.hanafuda.game.ai.algorithm;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.example.hanafuda.game.ai.AiAlgorithmResult;
import com.example.hanafuda.game.ai.AiDecisionTrace;
import com.example.hanafuda.game.ai.AiDecisionTraceStep;
import com.example.hanafuda.game.ai.AiMoveCandidate;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMovePlanner;
import com.example.hanafuda.game.ai.AiRandom;

@Component
public class RandomAiAlgorithm {

    public AiMoveCandidate choose(AiMoveContext context) {
        AiAlgorithmResult result = analyze(context);
        return result == null ? null : result.candidate();
    }

    public AiAlgorithmResult analyze(AiMoveContext context) {
        List<AiMoveCandidate> moves = AiMovePlanner.legalMoves(context.gameState());
        if (moves.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "RANDOM_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        AiMoveCandidate chosen = moves.get(AiRandom.nextInt(moves.size()));
        List<AiDecisionTraceStep> steps = moves.stream()
                .limit(6)
                .map(move -> AiDecisionTraceStep.fromCandidate(
                        move == chosen ? "Sorteada" : "Opcao legal",
                        move,
                        move == chosen ? "Esta jogada foi sorteada." : "Entrou no conjunto aleatorio."))
                .toList();

        return new AiAlgorithmResult(chosen, AiDecisionTrace.of(
                "RANDOM_PLAYER",
                "Escolheu uma jogada legal de forma uniforme, sem heuristica.",
                Map.of("legalMoves", moves.size(), "shownMoves", steps.size()),
                steps));
    }
}
