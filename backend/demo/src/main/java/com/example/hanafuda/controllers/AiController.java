package com.example.hanafuda.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.hanafuda.domain.dto.AiMoveRequestDTO;
import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.game.ai.AiStrategyRegistry;

@RestController
@RequestMapping("/ai")
public class AiController {

    private static final int INITIAL_HAND_SIZE = 8;
    private static final int DECK_SIZE = 48;

    private final AiStrategyRegistry aiStrategyRegistry;

    public AiController(AiStrategyRegistry aiStrategyRegistry) {
        this.aiStrategyRegistry = aiStrategyRegistry;
    }

    @PostMapping("/decide")
    public ResponseEntity<AiMoveDecision> decide(@RequestBody AiMoveRequestDTO request) {
        if (request == null || request.algorithmType() == null || request.algorithmType().isBlank()) {
            return ResponseEntity.badRequest().body(AiMoveDecision.error("algorithmType é obrigatório."));
        }

        try {
            AiAlgorithmType algorithmType = AiAlgorithmType.fromValue(request.algorithmType());
            AiMoveContext context = AiMoveContext.fromRequest(null, request);
            var state = context.gameState();
            if (state.hand().size() > INITIAL_HAND_SIZE
                    || (long) state.hand().size() + state.tableCards().size()
                            + state.capturedCards().size() + state.drawPileSize() > DECK_SIZE) {
                return ResponseEntity.badRequest().body(AiMoveDecision.error("Quantidade de cartas inválida."));
            }
            return ResponseEntity.ok(aiStrategyRegistry.getRequiredStrategy(algorithmType).decide(context));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.ok(AiMoveDecision.error(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.ok(AiMoveDecision.error("Falha ao calcular a jogada da IA."));
        }
    }
}
