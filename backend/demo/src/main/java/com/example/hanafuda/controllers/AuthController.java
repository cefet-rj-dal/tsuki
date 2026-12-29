package com.example.hanafuda.controllers;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.hanafuda.config.security.TokenService;
import com.example.hanafuda.domain.dto.AuthenticatedUserDTO;
import com.example.hanafuda.domain.dto.GoogleAuthRequest;
import com.example.hanafuda.domain.dto.LoginRequestDTO;
import com.example.hanafuda.domain.dto.LoginResponseDTO;
import com.example.hanafuda.domain.dto.RequestUserDTO;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.exceptions.CustomException;
import com.example.hanafuda.services.UserService;
import com.example.hanafuda.services.ImageUploadService;
import com.example.hanafuda.services.GoogleAuthService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final UserService userService;
    private final ImageUploadService imageUploadService;
    private final GoogleAuthService googleAuthService;

    @PostMapping("/login")
    public ResponseEntity login(@RequestBody LoginRequestDTO body) {
        if (body == null || body.email() == null || body.email().isBlank()
                || body.password() == null || body.password().isBlank()) {
            return ResponseEntity.badRequest().body("Informe o e-mail e a senha.");
        }
        User user = userRepository.findByEmailIgnoreCase(body.email().trim()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).body("E-mail ou senha incorretos.");
        }
        if (user.getPassword() == null || user.getPassword().isBlank()) {
            return ResponseEntity.badRequest().body("Conta vinculada ao Google. Use login com Google.");
        }
        if (passwordEncoder.matches(body.password(), user.getPassword())) {
            String token = tokenService.generateToken(user);
            var userDTO = new AuthenticatedUserDTO(user.getUserName(), user.getEmail(), user.getImgName(), user.getRole(), user.getAuthProvider());
            return ResponseEntity.ok(new LoginResponseDTO(userDTO, token));
        }
        return ResponseEntity.status(401).body("E-mail ou senha incorretos.");
    }

    @PostMapping("/google")
    public ResponseEntity<?> loginWithGoogle(@RequestBody GoogleAuthRequest body) {
        if (body == null || body.idToken() == null || body.idToken().isBlank()) {
            return ResponseEntity.badRequest().body("Token Google invalido.");
        }
        var response = googleAuthService.authenticate(body.idToken(), body.photoUrl());
        return ResponseEntity.ok(response);
    }

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    @PostMapping("/register")
    //nao usando DTO por conta do upload de imagem
    // @RequestBody RegisterRequestDTO body
    public ResponseEntity<?> register(@RequestParam("userName") String userName,
            @RequestParam("email") String email,
            @RequestParam("password") String password,
            @RequestParam(value = "image", required = false) MultipartFile image) {

        logger.info("Registrando novo usuário com email: {}", email);
        try {
            String imageUrl = null;
            if (image != null && !image.isEmpty()) {
                imageUrl = imageUploadService.uploadTempUserImage(image);
            }

            UUID userId = userService.createUser(new RequestUserDTO(userName, email, password, imageUrl));
            Optional<User> newUser = userService.getUserByID(userId.toString());

            if (newUser.isPresent()) {
                User user = newUser.get();
                String token = tokenService.generateToken(user);
                var userDTO = new AuthenticatedUserDTO(user.getUserName(), user.getEmail(), user.getImgName(), user.getRole(), user.getAuthProvider());
                return ResponseEntity.ok(new LoginResponseDTO(userDTO, token));
            }

            return ResponseEntity.status(500).body("Erro ao registrar usuário.");
        } catch (IOException e) {
            return ResponseEntity.status(503).body("Nao foi possivel enviar a foto. Tente cadastrar sem foto e adicione depois no perfil.");
        } catch (CustomException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Erro interno ao registrar usuário.");
        }
    }

    // Upload de imagem agora é centralizado no ImageService
    @GetMapping("/me")
    public ResponseEntity<AuthenticatedUserDTO> me(@AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        var userDTO = new AuthenticatedUserDTO(user.getUserName(), user.getEmail(), user.getImgName(), user.getRole(), user.getAuthProvider());
        return ResponseEntity.ok(userDTO);
    }
}
