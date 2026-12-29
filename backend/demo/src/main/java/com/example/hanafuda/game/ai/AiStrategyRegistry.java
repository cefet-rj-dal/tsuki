package com.example.hanafuda.game.ai;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.enums.AiAlgorithmType;

@Component
public class AiStrategyRegistry {

    private final Map<AiAlgorithmType, AiMoveStrategy> strategies;

    public AiStrategyRegistry(List<AiMoveStrategy> strategies) {
        this.strategies = strategies.stream()
                .collect(Collectors.toMap(
                        AiMoveStrategy::getAlgorithmType,
                        Function.identity(),
                        (left, right) -> {
                            throw new IllegalStateException(
                                    "Duplicate AI strategy registration for " + left.getAlgorithmType());
                        },
                        LinkedHashMap::new));
    }

    public AiMoveStrategy getRequiredStrategy(AiAlgorithmType algorithmType) {
        AiMoveStrategy strategy = strategies.get(algorithmType);
        if (strategy == null) {
            throw new IllegalArgumentException("No AI strategy registered for " + algorithmType);
        }
        return strategy;
    }

    public boolean supports(AiAlgorithmType algorithmType) {
        return strategies.containsKey(algorithmType);
    }

    public Set<AiAlgorithmType> supportedAlgorithmTypes() {
        return Set.copyOf(strategies.keySet());
    }
}
