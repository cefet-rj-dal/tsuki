package com.example.hanafuda.controllers;

import com.example.hanafuda.domain.dto.AiSimulationRequestDTO;
import com.example.hanafuda.domain.dto.AiSimulationResponseDTO;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.services.simulation.AiSimulationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/simulations")
public class SimulationController {

    private final AiSimulationService aiSimulationService;

    public SimulationController(AiSimulationService aiSimulationService) {
        this.aiSimulationService = aiSimulationService;
    }

    @PostMapping("/ai-vs-ai")
    public ResponseEntity<AiSimulationResponseDTO> runAiVsAiSimulation(
            @AuthenticationPrincipal User currentUser,
            @RequestBody AiSimulationRequestDTO request) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!currentUser.getRole().isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(aiSimulationService.runAiVsAiSimulation(request, currentUser.getUserId()));
    }
}
