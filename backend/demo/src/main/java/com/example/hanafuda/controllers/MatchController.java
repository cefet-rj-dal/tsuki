package com.example.hanafuda.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hanafuda.domain.dto.AiGameStateDTO;
import com.example.hanafuda.domain.dto.GameStateDTO;
import com.example.hanafuda.domain.dto.MatchResponseDTO;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.game.Move;
import com.example.hanafuda.game.ai.AiMoveDecision;
import com.example.hanafuda.services.MatchService;

@RestController
@RequestMapping("/match")
public class MatchController {

    private final MatchService matchService;

    public MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    private boolean isAdmin(User user) {
        return user != null && user.getRole().isAdmin();
    }

    @PostMapping("/start")
    public ResponseEntity<MatchResponseDTO> startMatch(
            @AuthenticationPrincipal User currentUser,
            @RequestParam(required = false) Integer opponentId,
            @RequestParam(required = false) String algorithmType,
            @RequestParam(required = false) String opponentName,
            @RequestParam(required = false) Boolean balancedDeals,
            @RequestParam(required = false) UUID userId) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (userId != null && !currentUser.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        if (!currentUser.getRole().isPlayer()) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.startMatch(currentUser.getUserId(), opponentId, algorithmType, opponentName, balancedDeals));
    }

    @GetMapping("/{matchId}")
    public ResponseEntity<MatchResponseDTO> getMatch(@PathVariable Integer matchId, @AuthenticationPrincipal User currentUser) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getMatch(matchId));
    }

    @GetMapping
    public ResponseEntity<List<MatchResponseDTO>> getAllMatches(@AuthenticationPrincipal User currentUser) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getAllMatches());
    }

    @GetMapping("/me/all")
    public ResponseEntity<List<MatchResponseDTO>> getMyMatches(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(matchService.getMatchesByUser(currentUser.getUserId()));
    }

    @GetMapping("/me/won")
    public ResponseEntity<List<MatchResponseDTO>> getMyWonMatches(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(matchService.getWonMatches(currentUser.getUserId()));
    }

    @GetMapping("/me/lost")
    public ResponseEntity<List<MatchResponseDTO>> getMyLostMatches(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(matchService.getLostMatches(currentUser.getUserId()));
    }

    @GetMapping("/me/drawn")
    public ResponseEntity<List<MatchResponseDTO>> getMyDrawnMatches(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(matchService.getDrawnMatches(currentUser.getUserId()));
    }

    @GetMapping("/user/{userId}/all")
    public ResponseEntity<List<MatchResponseDTO>> getMatchesByUser(@PathVariable UUID userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || !currentUser.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getMatchesByUser(userId));
    }

    @GetMapping("/user/{userId}/won")
    public ResponseEntity<List<MatchResponseDTO>> getWonMatches(@PathVariable UUID userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || !currentUser.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getWonMatches(userId));
    }

    @GetMapping("/user/{userId}/lost")
    public ResponseEntity<List<MatchResponseDTO>> getLostMatches(@PathVariable UUID userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || !currentUser.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getLostMatches(userId));
    }

    @GetMapping("/user/{userId}/drawn")
    public ResponseEntity<List<MatchResponseDTO>> getDrawnMatches(@PathVariable UUID userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || !currentUser.getUserId().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getDrawnMatches(userId));
    }

    private boolean canAccessMatch(Integer matchId, User currentUser) {
        if (currentUser == null) {
            return false;
        }
        return isAdmin(currentUser) || matchService.isMatchOwner(matchId, currentUser.getUserId());
    }

    @PostMapping("/{matchId}/move")
    public ResponseEntity<GameStateDTO> playMove(
            @PathVariable Integer matchId,
            @RequestBody Move move,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!canAccessMatch(matchId, currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.playMove(matchId, move));
    }

    @GetMapping("/{matchId}/state")
    public ResponseEntity<GameStateDTO> getMatchState(
            @PathVariable Integer matchId,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!canAccessMatch(matchId, currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getMatchState(matchId));
    }

    @PostMapping("/{matchId}/state")
    public ResponseEntity<GameStateDTO> syncMatchState(
            @PathVariable Integer matchId,
            @RequestBody GameStateDTO state,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!canAccessMatch(matchId, currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.syncMatchState(matchId, state));
    }

    @GetMapping("/{matchId}/ai-state")
    public ResponseEntity<AiGameStateDTO> getAiState(
            @PathVariable Integer matchId,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!canAccessMatch(matchId, currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.getAiGameState(matchId));
    }

    @PostMapping("/{matchId}/ai/decide")
    public ResponseEntity<AiMoveDecision> decideAiMove(
            @PathVariable Integer matchId,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!canAccessMatch(matchId, currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.decideAiMove(matchId));
    }

    @PostMapping("/{matchId}/finish")
    public ResponseEntity<MatchResponseDTO> finishMatch(
            @PathVariable Integer matchId,
            @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        if (!canAccessMatch(matchId, currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(matchService.finishMatch(matchId));
    }
}
