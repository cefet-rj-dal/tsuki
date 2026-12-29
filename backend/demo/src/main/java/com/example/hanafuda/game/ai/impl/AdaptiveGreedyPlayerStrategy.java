package com.example.hanafuda.game.ai.impl;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.game.ai.AbstractAiMoveStrategy;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.algorithm.AdaptiveGreedyAiAlgorithm;

@Component
public class AdaptiveGreedyPlayerStrategy extends AbstractAiMoveStrategy {

    private final AdaptiveGreedyAiAlgorithm algorithm;

    public AdaptiveGreedyPlayerStrategy(AdaptiveGreedyAiAlgorithm algorithm) {
        this.algorithm = algorithm;
    }

    @Override
    public AiAlgorithmType getAlgorithmType() {
        return AiAlgorithmType.ADAPTIVE_GREEDY_PLAYER;
    }

    @Override
    public AiMoveDecision decide(AiMoveContext context) {
        var result = algorithm.analyze(context);
        var candidate = result == null ? null : result.candidate();
        if (candidate == null) {
            return AiMoveDecision.noMove("Nao ha jogadas legais disponiveis.");
        }
        return AiMoveDecision.success(candidate.toMove(), "Heuristica adaptativa conforme estado da partida.", result.trace());
    }
}
