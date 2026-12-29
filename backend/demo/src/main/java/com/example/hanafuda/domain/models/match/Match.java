package com.example.hanafuda.domain.models.match;

import java.time.LocalDateTime;

import com.example.hanafuda.domain.enums.MatchResult;
import com.example.hanafuda.domain.models.opponent.Opponent;
import com.example.hanafuda.domain.models.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "matches")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Match {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "match_id", updatable = false, nullable = false)
    private Integer matchId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User player;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "opponent_id", nullable = false)
    private Opponent opponent;

    @Column(name = "score_obtained", nullable = false)
    private Integer scoreObtained;

    @Column(name = "score_opponent", nullable = false)
    private Integer scoreOpponent;

    // Horário de início da partida
    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    // Horário de término da partida
    @Column(name = "end_time")
    private LocalDateTime endTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "result", nullable = false)
    private MatchResult result;

    // JSON do estado da partida (opcional, para game state)
    @Column(name = "game_state", columnDefinition = "TEXT")
    private String gameState;
}
