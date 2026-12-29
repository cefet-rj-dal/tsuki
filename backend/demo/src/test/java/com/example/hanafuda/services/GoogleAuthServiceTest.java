package com.example.hanafuda.services;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.util.ReflectionTestUtils;
import com.example.hanafuda.config.security.TokenService;
import com.example.hanafuda.domain.enums.AuthProvider;
import com.example.hanafuda.domain.enums.Role;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;

class GoogleAuthServiceTest {
    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {" ", "https://example.com/custom-avatar.png"})
    void googleLoginUsesTheStoredPhotoWhenItExists(String savedPhoto) throws Exception {
        var users = mock(UserRepository.class);
        var verifier = mock(GoogleIdTokenVerifier.class);
        var service = new GoogleAuthService("test.apps.googleusercontent.com", users,
                mock(ScoreService.class), mock(TokenService.class));
        ReflectionTestUtils.setField(service, "verifier", verifier);
        var googleToken = mock(GoogleIdToken.class);
        var googlePhoto = "https://lh3.googleusercontent.com/google-avatar=s256-c";
        var payload = new GoogleIdToken.Payload().setSubject("verified-google-id")
                .setEmail("admin@example.com").setEmailVerified(true);
        payload.set("picture", googlePhoto);
        when(googleToken.getPayload()).thenReturn(payload);
        when(verifier.verify("signed-token")).thenReturn(googleToken);
        var admin = new User();
        admin.setUserName("Admin");
        admin.setRole(Role.ADMIN_PLAYER);
        admin.setAuthProvider(AuthProvider.GOOGLE);
        admin.setImgName(savedPhoto);
        when(users.findByGoogleId("verified-google-id")).thenReturn(Optional.of(admin));

        var response = service.authenticate("signed-token", null);

        if (savedPhoto == null || savedPhoto.isBlank()) {
            assertEquals(googlePhoto, response.user().imgName());
            verify(users).save(admin);
        } else {
            assertEquals(savedPhoto, response.user().imgName());
            verify(users, never()).save(admin);
        }
    }

    @Test
    void verifiedGoogleAccountLinksToPreparedAdminAndPersistsGoogleId() throws Exception {
        var users = mock(UserRepository.class);
        var scores = mock(ScoreService.class);
        var tokens = mock(TokenService.class);
        var verifier = mock(GoogleIdTokenVerifier.class);
        var service = new GoogleAuthService("test.apps.googleusercontent.com", users, scores, tokens);
        ReflectionTestUtils.setField(service, "verifier", verifier);
        var googleToken = mock(GoogleIdToken.class);
        var payload = new GoogleIdToken.Payload().setSubject("verified-google-id")
                .setEmail("admin@example.com").setEmailVerified(true);
        when(googleToken.getPayload()).thenReturn(payload);
        when(verifier.verify("signed-token")).thenReturn(googleToken);
        var admin = new User();
        admin.setEmail("admin@example.com");
        admin.setUserName("Admin");
        admin.setRole(Role.ADMIN);
        admin.setAuthProvider(AuthProvider.GOOGLE);
        when(users.findByGoogleId("verified-google-id")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.of(admin));
        service.authenticate("signed-token", null);
        assertEquals(Role.ADMIN, admin.getRole());
        assertEquals("verified-google-id", admin.getGoogleId());
        verify(users).save(admin);
        verify(tokens).generateToken(admin);
        verifyNoInteractions(scores);
    }
}
