package com.example.hanafuda.domain.dto;
import java.util.UUID;


public record ScoreUpdateRequest(UUID userId, int pointsToAdd) {

}
