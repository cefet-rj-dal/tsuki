package com.example.hanafuda.services;

import java.util.Collections;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.hanafuda.config.security.TokenService;
import com.example.hanafuda.domain.dto.AuthenticatedUserDTO;
import com.example.hanafuda.domain.dto.GoogleUserInfo;
import com.example.hanafuda.domain.dto.LoginResponseDTO;
import com.example.hanafuda.domain.enums.AuthProvider;
import com.example.hanafuda.domain.enums.Role;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.exceptions.CustomException;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.jackson2.JacksonFactory;

@Service
public class GoogleAuthService {

    private final GoogleIdTokenVerifier verifier;
    private final UserRepository userRepository;
    private final ScoreService scoreService;
    private final TokenService tokenService;

    public GoogleAuthService(
            @Value("${google.client_id}") String clientId,
            UserRepository userRepository,
            ScoreService scoreService,
            TokenService tokenService) {
        this.verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), JacksonFactory.getDefaultInstance())
                .setAudience(Collections.singletonList(clientId))
                .build();
        this.userRepository = userRepository;
        this.scoreService = scoreService;
        this.tokenService = tokenService;
    }

    @org.springframework.transaction.annotation.Transactional
    public LoginResponseDTO authenticate(String idTokenString, String fallbackPhotoUrl) {
        GoogleUserInfo userInfo = verify(idTokenString, fallbackPhotoUrl);

        Optional<User> byGoogleId = userRepository.findByGoogleId(userInfo.googleId());
        if (byGoogleId.isPresent()) {
            User existing = byGoogleId.get();
            updateProfileIfNeeded(existing, userInfo);
            return buildResponse(existing);
        }

        Optional<User> byEmail = userRepository.findByEmailIgnoreCase(userInfo.email());
        if (byEmail.isPresent()) {
            User existing = byEmail.get();
            if (existing.getAuthProvider() != AuthProvider.GOOGLE) {
                throw new CustomException("Conta com este email ja existe. Use login com email e senha.");
            }
            existing.setGoogleId(userInfo.googleId());
            userRepository.save(existing);
            updateProfileIfNeeded(existing, userInfo);
            return buildResponse(existing);
        }

        User created = createGoogleUser(userInfo);
        return buildResponse(created);
    }

    private GoogleUserInfo verify(String idTokenString, String fallbackPhotoUrl) {
        try {
            GoogleIdToken idToken = verifier.verify(idTokenString);
            if (idToken == null) {
                throw new CustomException("Token Google invalido.");
            }
            GoogleIdToken.Payload payload = idToken.getPayload();

            String googleId = payload.getSubject();
            String email = payload.getEmail();
            Boolean emailVerified = payload.getEmailVerified();
            String name = (String) payload.get("name");
            String picture = (String) payload.get("picture");
            if ((picture == null || picture.isBlank()) && fallbackPhotoUrl != null && !fallbackPhotoUrl.isBlank()) {
                picture = fallbackPhotoUrl;
            }
            picture = normalizePictureUrl(picture);

            if (googleId == null || email == null) {
                throw new CustomException("Token Google incompleto.");
            }
            if (emailVerified == null || !emailVerified.booleanValue()) {
                throw new CustomException("Email Google nao verificado.");
            }
            // A foto do Google ja tem uma URL publica; nao fazer upload no caminho do login.

            return new GoogleUserInfo(googleId, email, name, picture);
        } catch (Exception e) {
            throw new CustomException("Falha ao validar token Google.");
        }
    }

    private String normalizePictureUrl(String picture) {
        if (picture == null || picture.isBlank()) {
            return picture;
        }

        String normalized = picture.trim();
        if (normalized.startsWith("//")) {
            normalized = "https:" + normalized;
        }

        // Google usually returns small default avatars (e.g. =s96-c or ?sz=96).
        if (normalized.contains("googleusercontent.com")) {
            normalized = normalized.replaceAll("=s\\d+-c$", "=s256-c");
            normalized = normalized.replaceAll("([?&])sz=\\d+", "$1sz=256");
        }

        return normalized;
    }

    private User createGoogleUser(GoogleUserInfo info) {
        String userName = generateUserName(info);

        User user = new User();
        user.setUserName(userName);
        user.setEmail(info.email());
        user.setPassword(null);
        user.setImgName(info.picture());
        user.setRole(Role.USER);
        user.setAuthProvider(AuthProvider.GOOGLE);
        user.setGoogleId(info.googleId());

        User saved = userRepository.saveAndFlush(user);
        scoreService.createScoreForUser(saved);
        return saved;
    }

    private String generateUserName(GoogleUserInfo info) {
        String base = info.name();
        if (base == null || base.isBlank()) {
            base = info.email().split("@")[0];
        }
        base = base.trim().replaceAll("\\s+", "_");
        if (base.length() > 30) {
            base = base.substring(0, 30);
        }

        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUserName(candidate)) {
            candidate = base + "_" + suffix;
            suffix++;
        }
        return candidate;
    }

    private void updateProfileIfNeeded(User user, GoogleUserInfo info) {
        boolean changed = false;
        if ((user.getUserName() == null || user.getUserName().isBlank()) && info.name() != null && !info.name().isBlank()) {
            user.setUserName(info.name());
            changed = true;
        }
        if ((user.getImgName() == null || user.getImgName().isBlank())
                && info.picture() != null && !info.picture().isBlank()) {
            user.setImgName(info.picture());
            changed = true;
        }
        if (user.getAuthProvider() != AuthProvider.GOOGLE) {
            user.setAuthProvider(AuthProvider.GOOGLE);
            changed = true;
        }
        if (changed) {
            userRepository.save(user);
        }
    }

    private LoginResponseDTO buildResponse(User user) {
        String token = tokenService.generateToken(user);
        AuthenticatedUserDTO userDTO = new AuthenticatedUserDTO(
                user.getUserName(),
                user.getEmail(),
                user.getImgName(),
                user.getRole(),
                user.getAuthProvider());
        return new LoginResponseDTO(userDTO, token);
    }
}
