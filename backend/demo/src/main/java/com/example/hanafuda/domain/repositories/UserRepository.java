package com.example.hanafuda.domain.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.hanafuda.domain.models.user.User;

@Repository
public interface UserRepository extends JpaRepository<User, UUID>{
    //os métodos de CRUD já vem por default
    //o repositorio vai ser usado pelo service para fazer as operações no banco de dados
    boolean existsByEmail(String email);

    boolean existsByUserName(String userName);

    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByGoogleId(String googleId);
}
