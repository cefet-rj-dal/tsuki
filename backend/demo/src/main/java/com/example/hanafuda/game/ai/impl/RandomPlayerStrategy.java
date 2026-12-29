package com.example.hanafuda.game.ai.impl;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.game.ai.AbstractAiMoveStrategy;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.algorithm.RandomAiAlgorithm;

@Component
public class RandomPlayerStrategy extends AbstractAiMoveStrategy {

    private final RandomAiAlgorithm algorithm;

    public RandomPlayerStrategy(RandomAiAlgorithm algorithm) {
        this.algorithm = algorithm;
    }

    @Override
    public AiAlgorithmType getAlgorithmType() {
        return AiAlgorithmType.RANDOM_PLAYER;
    }

    @Override
    public AiMoveDecision decide(AiMoveContext context) {
        var result = algorithm.analyze(context);
        var candidate = result == null ? null : result.candidate();
        if (candidate == null) {
            return AiMoveDecision.noMove("Nao ha jogadas legais disponiveis.");
        }
        return AiMoveDecision.success(candidate.toMove(), "Escolha aleatoria entre as jogadas legais.", result.trace());
    }
}
