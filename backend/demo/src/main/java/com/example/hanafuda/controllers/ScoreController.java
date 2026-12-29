package com.example.hanafuda.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.hanafuda.domain.dto.ScoreResponseDTO;
import com.example.hanafuda.domain.dto.VictoryRankingDTO;
import com.example.hanafuda.domain.dto.ScoreUpdateRequest;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.exceptions.CustomException;
import com.example.hanafuda.services.ScoreService;

@RestController
@RequestMapping("/score")
public class ScoreController {

    @Autowired
    private final ScoreService scoreService;
    private final UserRepository userRepository;

    public ScoreController(ScoreService scoreService, UserRepository userRepository) {
        this.scoreService = scoreService;
        this.userRepository = userRepository;
    }

    private boolean isAdmin(User user) {
        return user != null && user.getRole().isAdmin();
    }

    // criar score
    @PostMapping("/{userId}")
    public ResponseEntity<String> createScore(@PathVariable UUID userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || (!currentUser.getUserId().equals(userId) && !isAdmin(currentUser))) {
            return ResponseEntity.status(403).build();
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("usuario nao encontrado com o ID " + userId));

        scoreService.createScoreForUser(user);
        return ResponseEntity.ok("score criado para o usuario " + user.getUserName());
    }

    // obter todos os scores (ranking)
    @GetMapping
    public ResponseEntity<List<ScoreResponseDTO>> getAllScores() {
        return ResponseEntity.ok(scoreService.getAllScores());
    }

    // obter ranking de vitorias
    @GetMapping("/victories")
    public ResponseEntity<List<VictoryRankingDTO>> getVictoryRanking() {
        return ResponseEntity.ok(scoreService.getVictoryRanking());
    }

    // obter score do usuario autenticado
    @GetMapping("/me")
    public ResponseEntity<ScoreResponseDTO> getMyScore(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        return scoreService.getScoreByUserId(currentUser.getUserId())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // obter score por userId (somente o proprio usuario ou admin)
    @GetMapping("/{userId}")
    public ResponseEntity<ScoreResponseDTO> getScoreByUserId(@PathVariable UUID userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || (!currentUser.getUserId().equals(userId) && !isAdmin(currentUser))) {
            return ResponseEntity.status(403).build();
        }
        return scoreService.getScoreByUserId(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // update scores (somente admin)
    @PutMapping("/update")
    public ResponseEntity<String> updateScore(@RequestBody ScoreUpdateRequest request, @AuthenticationPrincipal User currentUser) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        scoreService.updateScore(request.userId(), request.pointsToAdd());
        return ResponseEntity.ok("Pontuacao atualizada!");
    }

    // delete scores by id (somente o proprio usuario ou admin)
    @DeleteMapping("/{userId}")
    public ResponseEntity<String> deleteScore(@PathVariable("userId") UUID userId, @AuthenticationPrincipal User currentUser) {
        try {
            if (currentUser == null || (!currentUser.getUserId().equals(userId) && !isAdmin(currentUser))) {
                return ResponseEntity.status(403).build();
            }
            scoreService.deleteScoreByUserId(userId);
            return ResponseEntity.ok("Score deletado!");

        } catch (Exception e) {
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }
}
