package com.example.hanafuda.domain.repositories;

import com.example.hanafuda.domain.models.match.Match;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface MatchRepository extends JpaRepository<Match, Integer> {

    // buscar todas as partidas de um usuario
    List<Match> findByPlayer_UserId(UUID userId);

    // buscar todas as partidas concluidas
    List<Match> findByEndTimeIsNotNull();

    // listar partidas recentes
    Page<Match> findAllByOrderByStartTimeDesc(Pageable pageable);

    long countByEndTimeIsNotNull();

    long countByEndTimeIsNull();

    @Query("select avg(m.scoreObtained) from Match m where m.endTime is not null")
    Double avgScoreObtained();

    @Query("select avg(m.scoreOpponent) from Match m where m.endTime is not null")
    Double avgScoreOpponent();

    @Query(value = "select avg(extract(epoch from (end_time - start_time))) from matches where end_time is not null", nativeQuery = true)
    Double avgDurationSeconds();

    @Query("""
         select o.algorithmType as algorithmType,
                count(m) as totalMatches,
                sum(case when m.result = com.example.hanafuda.domain.enums.MatchResult.WIN then 1 else 0 end) as wins,
                sum(case when m.result = com.example.hanafuda.domain.enums.MatchResult.LOSS then 1 else 0 end) as losses,
                sum(case when m.result = com.example.hanafuda.domain.enums.MatchResult.DRAW then 1 else 0 end) as draws,
                avg(m.scoreObtained) as avgScoreUser,
                avg(m.scoreOpponent) as avgScoreOpponent
         from Match m
         join m.opponent o
         where m.endTime is not null
         group by o.algorithmType
         """)
    List<AiPerformanceProjection> getAiPerformance();
}
