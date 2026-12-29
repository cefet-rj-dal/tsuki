package com.example.hanafuda.game;
import java.time.LocalDateTime;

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
public class Move {
    private String player;
    private String cardPlayed;
    private String cardTaken;
    private LocalDateTime timestamp;
    private int scoreAfterMove;

}
