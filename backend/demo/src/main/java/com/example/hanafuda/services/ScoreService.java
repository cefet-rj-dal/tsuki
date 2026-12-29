package com.example.hanafuda.services;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import com.example.hanafuda.domain.dto.VictoryRankingDTO;
import com.example.hanafuda.domain.dto.ScoreResponseDTO;
import com.example.hanafuda.domain.enums.MatchResult;
import com.example.hanafuda.domain.models.score.Score;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.domain.repositories.MatchRepository;
import com.example.hanafuda.domain.repositories.ScoreRepository;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.exceptions.CustomException;
import com.example.hanafuda.game.utils.GameStateUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import jakarta.transaction.Transactional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class ScoreService {

    private static final Logger logger = LoggerFactory.getLogger(UserService.class);
    
    @Autowired
    private final ScoreRepository scoreRepository;
    private final UserRepository userRepository;
    private final MatchRepository matchRepository;

    public ScoreService(ScoreRepository scoreRepository, UserRepository userRepository, MatchRepository matchRepository) {
        this.scoreRepository = scoreRepository;
        this.userRepository = userRepository;
        this.matchRepository = matchRepository;
    }
    //criar score
    public void createScoreForUser(User user){
        if (scoreRepository.existsByUser_UserId(user.getUserId())) {
            throw new CustomException("Score já existe para esse usuário.");
        }
        Score score = new Score(user);
        scoreRepository.save(score);
    }
    //obter todos os scores
    public List<ScoreResponseDTO> getAllScores() {
        logger.info("buscando todos os scores");
        try {
            return scoreRepository.findAll().stream()
            .filter(score -> score.getUser() != null && score.getUser().getRole().isPlayer())
            .map(score -> new ScoreResponseDTO(
            score.getUser().getUserName(), 
            score.getUser().getImgName(), 
            score.getScore()
            )).collect(Collectors.toList());
        } catch (Exception e) {
            logger.error("Erro ao buscar todos os usuários: {}", e.getMessage(), e);
            throw new CustomException("Erro ao buscar todos os scores: "+ e.getMessage());
        }
    }

    public List<VictoryRankingDTO> getVictoryRanking() {
        logger.info("buscando ranking de vitórias");
        try {
            return userRepository.findAll().stream()
                    .filter(user -> user.getRole().isPlayer())
                    .map(user -> {
                        long victories = matchRepository.findByPlayer_UserId(user.getUserId()).stream()
                                .filter(match -> match.getResult() == MatchResult.WIN)
                                .filter(GameStateUtils::isFinishedPlayerMatch)
                                .count();
                        return new VictoryRankingDTO(
                                user.getUserName(),
                                user.getImgName(),
                                (int) victories
                        );
                    })
                    .sorted((left, right) -> {
                        int compareVictories = Integer.compare(right.victories(), left.victories());
                        if (compareVictories != 0) {
                            return compareVictories;
                        }
                        return left.userName().compareToIgnoreCase(right.userName());
                    })
                    .toList();
        } catch (Exception e) {
            logger.error("Erro ao buscar ranking de vitórias: {}", e.getMessage(), e);
            throw new CustomException("Erro ao buscar ranking de vitórias: " + e.getMessage());
        }
    }

    //obter todos os scores por id
    public Optional<ScoreResponseDTO> getScoreByUserId(UUID userId) {
        logger.info("Buscando score pelo id " + userId);
        try {
            if (!userRepository.existsById(userId)) {
                throw new CustomException("Usuário com ID " + userId + " não encontrado.");
            }
    
            return scoreRepository.findByUser_UserId(userId)
                .map(score -> new ScoreResponseDTO(
                    score.getUser().getUserName(),
                    score.getUser().getImgName(),
                    score.getScore()
                ));
        } catch (Exception e) {
            logger.error("Erro ao buscar pelo userId " + userId, e);
            throw new CustomException("Erro ao buscar pelo userId " + userId + ". " + e.getMessage());
        }
    }

    //atualizar scores
    @Transactional
    public Score updateScore(UUID userId, int pointsToAdd){
        logger.info("Atualizando score.......");
        try {
            Score score = scoreRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new CustomException("Usuario não encontrado"));
            score.setScore(score.getScore() + pointsToAdd);
            return scoreRepository.save(score);
        } catch (Exception e) {
            throw new CustomException("Erro ao atualizar o score. " + e.getMessage());
        }
    }

    //deletar scores (so quando o usuario for deletado)
    @Transactional
    public void deleteScoreByUserId(UUID userId) {
        try {
            if (!userRepository.existsById(userId)) {
                throw new CustomException("Usuário com ID " + userId + " não encontrado.");
            }
            scoreRepository.deleteByUser_UserId(userId);
        } catch (Exception e) {
            throw new CustomException("Erro ao excluir o score. "+ e.getMessage());
        }
        
    }

}
