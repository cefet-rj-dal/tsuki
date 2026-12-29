package com.example.hanafuda.domain.dto;

// dto de resposta para scores (sem userId)
public record ScoreResponseDTO(
    String userName,
    String imgName,
    Integer score
) {}

