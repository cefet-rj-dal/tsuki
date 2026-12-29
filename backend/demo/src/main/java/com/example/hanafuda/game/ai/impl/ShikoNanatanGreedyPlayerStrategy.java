package com.example.hanafuda.game.ai.impl;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.game.ai.AbstractAiMoveStrategy;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.algorithm.ShikoNanatanGreedyAiAlgorithm;

@Component
public class ShikoNanatanGreedyPlayerStrategy extends AbstractAiMoveStrategy {

    private final ShikoNanatanGreedyAiAlgorithm algorithm;

    public ShikoNanatanGreedyPlayerStrategy(ShikoNanatanGreedyAiAlgorithm algorithm) {
        this.algorithm = algorithm;
    }

    @Override
    public AiAlgorithmType getAlgorithmType() {
        return AiAlgorithmType.SHIKO_NANATAN_GREEDY_PLAYER;
    }

    @Override
    public AiMoveDecision decide(AiMoveContext context) {
        var result = algorithm.analyze(context);
        var candidate = result == null ? null : result.candidate();
        if (candidate == null) {
            return AiMoveDecision.noMove("Nao ha jogadas legais disponiveis.");
        }
        return AiMoveDecision.success(candidate.toMove(), "Prioridade em Shiko e Nanatan.", result.trace());
    }
}
