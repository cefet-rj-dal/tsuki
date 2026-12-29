package com.example.hanafuda.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;
import java.util.UUID;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import com.example.hanafuda.domain.enums.Role;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.services.MatchService;

class MatchRolesTest {
    @ParameterizedTest
    @EnumSource(Role.class)
    void separatesPlayingFromAdministration(Role role) {
        var service = mock(MatchService.class);
        var controller = new MatchController(service);
        var user = new User();
        user.setUserId(UUID.randomUUID());
        user.setRole(role);
        var start = controller.startMatch(user, null, null, null, false, null);
        assertEquals(role == Role.ADMIN ? 403 : 200, start.getStatusCode().value());
        if (role == Role.ADMIN) verifyNoInteractions(service);
        else verify(service).startMatch(user.getUserId(), null, null, null, false);
        var all = controller.getAllMatches(user);
        assertEquals(role == Role.USER ? 403 : 200, all.getStatusCode().value());
    }
}
