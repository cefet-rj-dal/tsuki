package com.example.hanafuda.controllers;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.hanafuda.domain.dto.AuthenticatedUserDTO;
import com.example.hanafuda.domain.dto.ChangePasswordDTO;
import com.example.hanafuda.domain.dto.RequestUserDTO;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.exceptions.CustomException;
import com.example.hanafuda.services.ImageUploadService;
import com.example.hanafuda.services.UserService;

import jakarta.persistence.EntityNotFoundException;

@RestController
@RequestMapping("/user")
public class UserController {

    private final ImageUploadService imageUploadService;

    @Autowired
    private final UserService userService;

    public UserController(UserService userService, ImageUploadService imageUploadService) {
        this.userService = userService;
        this.imageUploadService = imageUploadService;
    }

    private AuthenticatedUserDTO toAuthDTO(User user) {
        return new AuthenticatedUserDTO(user.getUserName(), user.getEmail(), user.getImgName(), user.getRole(), user.getAuthProvider());
    }

    private boolean isAdmin(User user) {
        return user != null && user.getRole().isAdmin();
    }

    // update image by id (only self)
    @PutMapping("/{userId}/image")
    public ResponseEntity<?> updateUserImage(
            @PathVariable("userId") String userId,
            @AuthenticationPrincipal User currentUser,
            @RequestParam("image") MultipartFile image) {
        try {
            if (currentUser == null || !currentUser.getUserId().toString().equals(userId)) {
                return ResponseEntity.status(403).build();
            }
            String imageUrl = imageUploadService.uploadImage(userId, image);
            User updatedUser = userService.updateUserImage(userId, imageUrl);
            return ResponseEntity.ok(toAuthDTO(updatedUser));
        } catch (EntityNotFoundException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // get all users (admin only)
    @GetMapping
    public ResponseEntity<?> getAllUsers(@AuthenticationPrincipal User currentUser) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        List<AuthenticatedUserDTO> users = userService.getAllUsers()
                .stream()
                .map(this::toAuthDTO)
                .toList();
        return ResponseEntity.ok(users);
    }

    // get by id (only self)
    @GetMapping("/{userId}")
    public ResponseEntity<?> getUserById(@PathVariable("userId") String userId, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || !currentUser.getUserId().toString().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        var user = userService.getUserByID(userId);
        return user.map(value -> ResponseEntity.ok(toAuthDTO(value)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // update by id (only self)
    @PutMapping("/{userId}")
    public ResponseEntity<?> updateUser(@PathVariable("userId") String userId, @RequestBody RequestUserDTO user, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null || !currentUser.getUserId().toString().equals(userId)) {
            return ResponseEntity.status(403).build();
        }
        var updatedUser = userService.updateUser(userId, user);
        return updatedUser.map(value -> ResponseEntity.ok(toAuthDTO(value)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // delete by id (only self)
    @DeleteMapping("/{userId}")
    public ResponseEntity<String> deleteUser(@PathVariable("userId") String userId, @AuthenticationPrincipal User currentUser) {
        try {
            if (currentUser == null || !currentUser.getUserId().toString().equals(userId)) {
                return ResponseEntity.status(403).build();
            }
            userService.deleteUser(userId);
            return ResponseEntity.ok("Usuario deletado com sucesso! ID: " + userId);
        } catch (CustomException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    // endpoints "me"
    @GetMapping("/me")
    public ResponseEntity<AuthenticatedUserDTO> getMe(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(toAuthDTO(currentUser));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateMe(@RequestBody RequestUserDTO user, @AuthenticationPrincipal User currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).build();
        }
        var updatedUser = userService.updateUser(currentUser.getUserId().toString(), user);
        return updatedUser.map(value -> ResponseEntity.ok(toAuthDTO(value)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/me/image")
    public ResponseEntity<?> updateMeImage(
            @AuthenticationPrincipal User currentUser,
            @RequestParam("image") MultipartFile image) {
        try {
            if (currentUser == null) {
                return ResponseEntity.status(401).build();
            }
            String imageUrl = imageUploadService.uploadImage(currentUser.getUserId().toString(), image);
            User updatedUser = userService.updateUserImage(currentUser.getUserId().toString(), imageUrl);
            return ResponseEntity.ok(toAuthDTO(updatedUser));
        } catch (EntityNotFoundException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    @PutMapping("/me/password")
    public ResponseEntity<?> changeMePassword(
            @AuthenticationPrincipal User currentUser,
            @RequestBody ChangePasswordDTO body) {
        try {
            if (currentUser == null) {
                return ResponseEntity.status(401).build();
            }
            if (body == null) {
                return ResponseEntity.badRequest().body("Dados de senha inválidos.");
            }
            userService.changePassword(currentUser.getUserId().toString(), body.currentPassword(), body.newPassword());
            return ResponseEntity.ok("Senha alterada com sucesso.");
        } catch (CustomException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Erro ao alterar senha.");
        }
    }

    @DeleteMapping("/me")
    public ResponseEntity<String> deleteMe(@AuthenticationPrincipal User currentUser) {
        try {
            if (currentUser == null) {
                return ResponseEntity.status(401).build();
            }
            userService.deleteUser(currentUser.getUserId().toString());
            return ResponseEntity.ok("Usuario deletado com sucesso!");
        } catch (CustomException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }
}
