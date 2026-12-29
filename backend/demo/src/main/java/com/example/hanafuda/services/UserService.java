package com.example.hanafuda.services;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.example.hanafuda.domain.models.score.Score;
import com.example.hanafuda.domain.repositories.ScoreRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.hanafuda.controllers.ScoreController;
import com.example.hanafuda.domain.dto.RequestUserDTO;
import com.example.hanafuda.domain.enums.AuthProvider;
import com.example.hanafuda.domain.enums.Role;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.exceptions.CustomException;

import jakarta.transaction.Transactional;

@Service
public class UserService {
    
    private static final Logger logger = LoggerFactory.getLogger(UserService.class);
    
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ScoreRepository scoreRepository;
    private final ScoreService scoreService;
    
    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, ScoreRepository scoreRepository, ScoreService scoreService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.scoreRepository = scoreRepository;
        this.scoreService = scoreService;
    }
    // Atualiza apenas o campo imgName do usuário
    @Transactional
    public Optional<User> updateUserImgName(String userId, String imgName) {
        try {
            Optional<User> existingUserOpt = userRepository.findById(UUID.fromString(userId));
            if (existingUserOpt.isEmpty()) {
                throw new CustomException("Usuário não encontrado com ID: " + userId);
            }
            User existingUser = existingUserOpt.get();
            // Limita o tamanho do nome da imagem
            if (imgName != null && !imgName.isBlank()) {
                if (imgName.length() > 255) {
                    imgName = imgName.substring(imgName.length() - 255);
                }
                existingUser.setImgName(imgName);
            }
            User updatedUser = userRepository.save(existingUser);
            logger.info("Imagem do usuário atualizada com sucesso: ID {}", updatedUser.getUserId());
            return Optional.of(updatedUser);
        } catch (Exception e) {
            logger.error("Erro ao atualizar imagem do usuário com ID {}: {}", userId, e.getMessage(), e);
            throw new CustomException("Erro ao atualizar imagem do usuário com ID " + userId + ": " + e.getMessage());
        }
    }
    
    @Transactional
    public UUID createUser(RequestUserDTO userDTO) {
        logger.info("Criando novo usuário com email: {}", userDTO.email());

        try {
            if (userDTO.email() == null || userDTO.email().isBlank()
                    || userDTO.userName() == null || userDTO.userName().isBlank()
                    || userDTO.password() == null || userDTO.password().length() < 8) {
                throw new CustomException("Informe nome, e-mail e senha de pelo menos 8 caracteres.");
            }
            Optional<User> existing = userRepository.findByEmailIgnoreCase(userDTO.email().trim());
            if (existing.isPresent()) {
                if (existing.get().getAuthProvider() == AuthProvider.GOOGLE) {
                    throw new CustomException("Esse email ja esta vinculado ao Google. Use login com Google.");
                }
                throw new CustomException("Esse email ja esta em uso!");
            }
            if (userRepository.existsByUserName(userDTO.userName().trim())) {
                throw new CustomException("Esse nome ja esta em uso!");
            }

            // Cria uma nova entidade User
            User user = new User(
                    null, // O ID é gerado automaticamente pelo Hibernate
                    userDTO.userName().trim(),
                    userDTO.email().trim().toLowerCase(java.util.Locale.ROOT),
                    passwordEncoder.encode(userDTO.password()),
                    userDTO.imgName(),
                    Role.USER
            );
            user.setAuthProvider(AuthProvider.LOCAL);

            // Salva o usuário no banco de dados
            User userSaved = userRepository.saveAndFlush(user);
            logger.info("Usuário criado com sucesso: ID {}", userSaved.getUserId());
            // cria o score
            if (userSaved.getUserId() == null) {
                throw new IllegalStateException("O ID do usuario não foi gerado.");
            }
            scoreService.createScoreForUser(userSaved);
            return userSaved.getUserId();
        } catch (Exception e) {
            logger.error("Erro ao criar usuário: {}", e.getMessage(), e);
            throw new CustomException("Erro ao criar usuário: " + e.getMessage());
        }

    }

    public Optional<User> getUserByID(String id) {
        logger.info("Buscando usuário com ID: {}", id);
        try {
            return userRepository.findById(UUID.fromString(id));
        } catch (Exception e) {
            logger.error("Erro ao buscar usuário com ID {}: {}", id, e.getMessage(), e);
            throw new CustomException("Erro ao buscar usuário com ID " + id + ": " + e.getMessage());
        }
    }

    public List<User> getAllUsers() {
        logger.info("Buscando todos os usuários");
        try {
            return userRepository.findAll();
        } catch (Exception e) {
            logger.error("Erro ao buscar todos os usuários: {}", e.getMessage(), e);
            throw new CustomException("Erro ao buscar todos os usuários: " + e.getMessage());
        }
    }

    @Transactional
    public Optional<User> updateUser(String userId, RequestUserDTO userDTO) {
        logger.info("Atualizando usuário com ID: {}", userId);
        try {
            Optional<User> existingUserOpt = userRepository.findById(UUID.fromString(userId));
            if (existingUserOpt.isEmpty()) {
                throw new CustomException("Usuário não encontrado com ID: " + userId);
            }

            User existingUser = existingUserOpt.get();

            // Só verifica duplicidade se o campo foi realmente enviado
            List<User> usersWithEmail = userRepository.findAll();

            // Atualizar nome se informado
            if (userDTO.userName() != null && !userDTO.userName().isBlank()) {
                for (User user : usersWithEmail) {
                    if (user.getUserName().equals(userDTO.userName())
                            && !userDTO.userName().equals(existingUser.getUserName())) {
                        throw new CustomException("Esse nome de usuário já está em uso!");
                    }
                }
                existingUser.setUserName(userDTO.userName());
            }

            // Atualizar email se informado
            if (existingUser.getAuthProvider() != AuthProvider.GOOGLE && userDTO.email() != null && !userDTO.email().isBlank()) {
                for (User user : usersWithEmail) {
                    if (user.getEmail().equals(userDTO.email())
                            && !userDTO.email().equals(existingUser.getEmail())) {
                        throw new CustomException("Esse email já está em uso!");
                    }
                }
                existingUser.setEmail(userDTO.email());
            }

            // Atualizar senha se informada
            if (existingUser.getAuthProvider() != AuthProvider.GOOGLE && userDTO.password() != null && !userDTO.password().isBlank()) {
                existingUser.setPassword(passwordEncoder.encode(userDTO.password()));
            }

            User updatedUser = userRepository.save(existingUser);
            logger.info("Usuário atualizado com sucesso: ID {}", updatedUser.getUserId());
            return Optional.of(updatedUser);

        } catch (Exception e) {
            logger.error("Erro ao atualizar usuário com ID {}: {}", userId, e.getMessage(), e);
            throw new CustomException("Erro ao atualizar usuário com ID " + userId + ": " + e.getMessage());
        }
    }

    @Transactional
    public User updateUserImage (String userId, String imageUrl) {
        User user = userRepository.findById(UUID.fromString(userId))
                .orElseThrow(() -> new CustomException("Usuário não encontrado com ID: " + userId));
        user.setImgName(imageUrl);
        return userRepository.save(user);
    }

    @Transactional
    public void changePassword(String userId, String currentPassword, String newPassword) {
        User user = userRepository.findById(UUID.fromString(userId))
                .orElseThrow(() -> new CustomException("Usuário não encontrado com ID: " + userId));

        if (user.getAuthProvider() != AuthProvider.LOCAL) {
            throw new CustomException("Alteração de senha disponível apenas para contas locais.");
        }
        if (currentPassword == null || currentPassword.isBlank()) {
            throw new CustomException("Senha atual é obrigatória.");
        }
        if (newPassword == null || newPassword.isBlank()) {
            throw new CustomException("Nova senha é obrigatória.");
        }
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new CustomException("Senha atual incorreta.");
        }
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new CustomException("A nova senha deve ser diferente da senha atual.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public void deleteUser(String userId) {
        logger.info("Deletando usuário com ID: {}", userId);
        try {
            Optional<User> existingUserOpt = userRepository.findById(UUID.fromString(userId));

            if (existingUserOpt.isEmpty()) {
                logger.warn("Usuário não encontrado com ID: {}", userId);
                throw new CustomException("Usuário não encontrado com ID: " + userId);
            }

            scoreService.deleteScoreByUserId(UUID.fromString(userId));
            userRepository.delete(existingUserOpt.get());
            logger.info("Usuário deletado com sucesso: ID {}", userId);
        } catch (IllegalArgumentException e) {
            logger.error("ID inválido: {}", userId);
            throw new CustomException("ID inválido: " + userId);
        } catch (Exception e) {
            logger.error("Erro ao deletar usuário com ID {}: {}", userId, e.getMessage(), e);
            throw new CustomException("Erro ao deletar usuário com ID " + userId + ": " + e.getMessage());
        }
    }
}

