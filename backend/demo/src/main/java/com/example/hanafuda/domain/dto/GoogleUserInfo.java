package com.example.hanafuda.domain.dto;

public record GoogleUserInfo(
        String googleId,
        String email,
        String name,
        String picture
) {
}
