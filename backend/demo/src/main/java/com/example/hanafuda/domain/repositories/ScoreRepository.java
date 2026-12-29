package com.example.hanafuda.domain.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.hanafuda.domain.models.score.Score;

@Repository
public interface ScoreRepository extends JpaRepository<Score, UUID> {

    Optional<Score> findByUser_UserId(UUID userId);

    Optional<Score> deleteByUser_UserId(UUID userId);

    boolean existsByUser_UserId(UUID userId);

}
