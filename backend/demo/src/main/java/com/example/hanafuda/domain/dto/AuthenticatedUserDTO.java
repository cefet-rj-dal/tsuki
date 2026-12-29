package com.example.hanafuda.domain.dto;

import com.example.hanafuda.domain.enums.Role;
import com.example.hanafuda.domain.enums.AuthProvider;

// DTO para retornar dados do usuario autenticado
// nao retorna entidade User inteira (sem id e sem senha)
public record AuthenticatedUserDTO(
        String userName,
        String email,
        String imgName,
        Role role,
        AuthProvider authProvider
) {}
