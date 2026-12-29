package com.example.hanafuda.game;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GameState {

    private List<String> userHand;
    private List<String> opponentHand;
    private List<String> tableCards;
    private List<String> drawPile;
    private List<String> userCapturedCards;
    private List<String> opponentCapturedCards;
    private List<Move> moves;
    private String currentTurn;
    private String turnPhase;
    private String pendingDrawnCard;
    private String specialVictoryYaku;
    private String gameMode;
    private Boolean captureRequired;
    private int turnIndex;
    private int scoreUser;
    private int scoreOpponent;
    private String status;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
}
