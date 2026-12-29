package com.example.hanafuda.domain.dto;

import java.time.LocalDateTime;

public record MoveDTO(

    String player,
    String cardPlayed,
    String cardTaken,
    LocalDateTime timestamp,
    int scoreAfterMove

) {

}
