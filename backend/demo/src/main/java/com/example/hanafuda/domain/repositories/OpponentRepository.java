package com.example.hanafuda.domain.repositories;

import java.util.List;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.domain.models.opponent.Opponent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;


@Repository
public interface OpponentRepository extends JpaRepository<Opponent, Integer> {

    // buscar oponente pelo nome
    Opponent findByName(String name);

    List<Opponent> findAllByAlgorithmTypeOrderByIdAsc(AiAlgorithmType algorithmType);
}
