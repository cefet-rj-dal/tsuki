package com.example.hanafuda.game.ai.impl;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.game.ai.AbstractAiMoveStrategy;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.algorithm.NanatanGreedyAiAlgorithm;

@Component
public class NanatanGreedyPlayerStrategy extends AbstractAiMoveStrategy {

    private final NanatanGreedyAiAlgorithm algorithm;

    public NanatanGreedyPlayerStrategy(NanatanGreedyAiAlgorithm algorithm) {
        this.algorithm = algorithm;
    }

    @Override
    public AiAlgorithmType getAlgorithmType() {
        return AiAlgorithmType.NANATAN_GREEDY_PLAYER;
    }

    @Override
    public AiMoveDecision decide(AiMoveContext context) {
        var result = algorithm.analyze(context);
        var candidate = result == null ? null : result.candidate();
        if (candidate == null) {
            return AiMoveDecision.noMove("Nao ha jogadas legais disponiveis.");
        }
        return AiMoveDecision.success(candidate.toMove(), "Prioridade em faixas (Nanatan).", result.trace());
    }
}
