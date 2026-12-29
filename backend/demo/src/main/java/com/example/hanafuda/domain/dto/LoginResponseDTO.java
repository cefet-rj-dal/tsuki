package com.example.hanafuda.domain.dto;

// DTO pra resposta de login com token e dados do usuario (sem userId)
public record LoginResponseDTO(
        AuthenticatedUserDTO user,
        String token
) {}
