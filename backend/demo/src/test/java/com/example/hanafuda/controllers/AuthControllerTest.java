package com.example.hanafuda.controllers;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import com.example.hanafuda.domain.dto.LoginRequestDTO;
import com.example.hanafuda.domain.repositories.UserRepository;

class AuthControllerTest {
    @Test
    void unknownEmailReturnsUnauthorizedInsteadOfServerError() {
        var users = mock(UserRepository.class);
        when(users.findByEmailIgnoreCase("missing@example.com")).thenReturn(Optional.empty());
        var controller = new AuthController(users, null, null, null, null, null);
        var response = controller.login(new LoginRequestDTO(" missing@example.com ", "password"));
        assertEquals(401, response.getStatusCode().value());
        verify(users).findByEmailIgnoreCase("missing@example.com");
    }

    @Test
    void missingCredentialsDoNotQueryDatabase() {
        var users = mock(UserRepository.class);
        var controller = new AuthController(users, null, null, null, null, null);
        assertEquals(400, controller.login(new LoginRequestDTO(null, null)).getStatusCode().value());
        verifyNoInteractions(users);
    }
}
