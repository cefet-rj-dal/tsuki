package com.example.hanafuda.domain.enums;

public enum Role {
    USER,
    ADMIN,
    ADMIN_PLAYER;

    public boolean isAdmin() {
        return this == ADMIN || this == ADMIN_PLAYER;
    }

    public boolean isPlayer() {
        return this == USER || this == ADMIN_PLAYER;
    }
}
