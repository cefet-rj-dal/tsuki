package com.example.hanafuda.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;
import java.util.UUID;
import org.junit.jupiter.api.Test;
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

    @Test
    void blocksAccessToAnotherUsersMatchStateAndFinish() {
        var service = mock(MatchService.class);
        var controller = new MatchController(service);
        var intruder = new User();
        intruder.setUserId(UUID.randomUUID());
        intruder.setRole(Role.USER);
        when(service.isMatchOwner(42, intruder.getUserId())).thenReturn(false);

        assertEquals(403, controller.getMatchState(42, intruder).getStatusCode().value());
        assertEquals(403, controller.finishMatch(42, intruder).getStatusCode().value());
        verify(service, never()).getMatchState(42);
        verify(service, never()).finishMatch(42);
    }
}
