package com.example.hanafuda.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.example.hanafuda.domain.enums.MatchResult;
import com.example.hanafuda.domain.enums.Role;
import com.example.hanafuda.domain.models.match.Match;
import com.example.hanafuda.domain.models.opponent.Opponent;
import com.example.hanafuda.domain.models.score.Score;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.MatchRepository;
import com.example.hanafuda.domain.repositories.ScoreRepository;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.game.GameState;
import com.example.hanafuda.game.utils.GameStateUtils;

class ScoreServiceTest {
    @Test
    void personalHistoryAndVictoryRankingCountOnlyFinishedPlayerMatches() {
        var users = mock(UserRepository.class);
        var matches = mock(MatchRepository.class);
        var scores = new ScoreService(mock(ScoreRepository.class), users, matches);
        var history = new MatchService(matches, users, null, scores, null);
        var player = new User();
        player.setUserId(UUID.randomUUID());
        player.setUserName("Jogadora");
        player.setRole(Role.ADMIN_PLAYER);

        var win = match(1, player, MatchResult.WIN, "ADVANCED");
        var loss = match(2, player, MatchResult.LOSS, "ADVANCED");
        var legacyDraw = match(3, player, MatchResult.DRAW, null);
        var observedWin = match(4, player, MatchResult.WIN, "AI_VS_AI");
        var observedLoss = match(5, player, MatchResult.LOSS, "AI_VS_AI");
        var observedDraw = match(6, player, MatchResult.DRAW, "ai_vs_ai");
        var unfinishedWin = match(7, player, MatchResult.WIN, "ADVANCED");
        unfinishedWin.setEndTime(null);
        var records = List.of(win, loss, legacyDraw, observedWin, observedLoss, observedDraw, unfinishedWin);
        when(matches.findByPlayer_UserId(player.getUserId())).thenReturn(records);
        when(matches.findAll()).thenReturn(records);
        when(users.findAll()).thenReturn(List.of(player));

        assertEquals(3, history.getMatchesByUser(player.getUserId()).size());
        var wins = history.getWonMatches(player.getUserId());
        assertEquals(1, wins.size());
        assertEquals(win.getMatchId(), wins.getFirst().matchId());
        assertEquals(loss.getMatchId(), history.getLostMatches(player.getUserId()).getFirst().matchId());
        assertEquals(1, history.getLostMatches(player.getUserId()).size());
        assertEquals(legacyDraw.getMatchId(), history.getDrawnMatches(player.getUserId()).getFirst().matchId());
        assertEquals(1, history.getDrawnMatches(player.getUserId()).size());
        assertEquals(wins.size(), scores.getVictoryRanking().getFirst().victories());
        assertEquals(records.size(), history.getAllMatches().size());
    }

    private Match match(int id, User player, MatchResult result, String mode) {
        var match = new Match();
        match.setMatchId(id);
        match.setPlayer(player);
        match.setOpponent(new Opponent());
        match.setResult(result);
        match.setEndTime(LocalDateTime.of(2026, 1, 1, 12, 0));
        if (mode != null) {
            GameStateUtils.updateGameState(GameState.builder().gameMode(mode).build(), match);
        }
        return match;
    }

    @Test
    void promotionToAdminPreservesPlayerRankings() {
        var scores = mock(ScoreRepository.class);
        var users = mock(UserRepository.class);
        var matches = mock(MatchRepository.class);
        var service = new ScoreService(scores, users, matches);
        var player = new User();
        player.setUserId(UUID.randomUUID());
        player.setUserName("Jogadora");
        player.setRole(Role.USER);
        when(scores.findAll()).thenReturn(List.of(new Score(player, 120)));
        when(users.findAll()).thenReturn(List.of(player));
        when(matches.findByPlayer_UserId(player.getUserId())).thenReturn(List.of());

        var pointsBefore = service.getAllScores();
        var victoriesBefore = service.getVictoryRanking();
        player.setRole(Role.ADMIN_PLAYER);

        assertEquals(pointsBefore, service.getAllScores());
        assertEquals(victoriesBefore, service.getVictoryRanking());
        assertEquals(1, service.getAllScores().size());
        player.setRole(Role.ADMIN);
        assertEquals(List.of(), service.getAllScores());
        assertEquals(List.of(), service.getVictoryRanking());
    }
}
