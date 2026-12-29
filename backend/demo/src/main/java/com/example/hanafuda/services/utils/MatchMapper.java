package com.example.hanafuda.services.utils;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

import com.example.hanafuda.domain.dto.GameStateDTO;
import com.example.hanafuda.domain.dto.MatchResponseDTO;
import com.example.hanafuda.domain.dto.MoveDTO;
import com.example.hanafuda.domain.models.match.Match;
import com.example.hanafuda.game.GameState;
import com.example.hanafuda.game.Move;
import com.example.hanafuda.game.utils.GameStateUtils;

public class MatchMapper {

    public static MatchResponseDTO toDTO(Match match) {
        GameState state = match == null ? null : new GameStateUtils().getGameStateObject(match);
        return new MatchResponseDTO(
                match.getMatchId(),
                match.getOpponent().getId(),
                match.getOpponent().getName(),
                match.getPlayer().getUserName(),
                match.getScoreObtained(),
                match.getScoreOpponent(),
                match.getEndTime() == null ? null : match.getResult(),
                state == null ? null : state.getCurrentTurn(),
                state == null ? null : state.getTurnPhase(),
                state == null ? null : state.getGameMode(),
                state == null ? 0 : state.getTurnIndex(),
                state == null || state.getDrawPile() == null ? 0 : state.getDrawPile().size(),
                match.getStartTime(),
                match.getEndTime()
        );
    }

    public static List<MatchResponseDTO> toDTOList(List<Match> matches) {
        if (matches == null) return null;
        return matches.stream().map(MatchMapper::toDTO).collect(Collectors.toList());
    }

    public static GameStateDTO toDTO(GameState state) {
        return new GameStateDTO(
                safeList(state == null ? null : state.getUserHand()),
                safeList(state == null ? null : state.getOpponentHand()),
                safeList(state == null ? null : state.getTableCards()),
                safeList(state == null ? null : state.getDrawPile()),
                safeList(state == null ? null : state.getUserCapturedCards()),
                safeList(state == null ? null : state.getOpponentCapturedCards()),
                state == null || state.getMoves() == null ? null : state.getMoves().stream().map(MatchMapper::toDTO).collect(Collectors.toList()),
                state == null ? null : state.getCurrentTurn(),
                state == null ? null : state.getTurnPhase(),
                state == null ? null : state.getPendingDrawnCard(),
                state == null ? null : state.getSpecialVictoryYaku(),
                state == null ? null : state.getGameMode(),
                state == null ? null : state.getCaptureRequired(),
                state == null ? 0 : state.getTurnIndex(),
                state == null ? 0 : state.getScoreUser(),
                state == null ? 0 : state.getScoreOpponent(),
                state == null ? null : state.getStatus(),
                state == null ? null : state.getStartTime(),
                state == null ? null : state.getEndTime()
        );
    }

    public static GameState fromDTO(GameStateDTO dto) {
        if (dto == null) {
            return null;
        }

        return GameState.builder()
                .userHand(safeList(dto.userHand()))
                .opponentHand(safeList(dto.opponentHand()))
                .tableCards(safeList(dto.tableCards()))
                .drawPile(safeList(dto.drawPile()))
                .userCapturedCards(safeList(dto.userCapturedCards()))
                .opponentCapturedCards(safeList(dto.opponentCapturedCards()))
                .moves(dto.moves() == null ? null : dto.moves().stream().map(MatchMapper::fromDTO).collect(Collectors.toList()))
                .currentTurn(dto.currentTurn())
                .turnPhase(dto.turnPhase())
                .pendingDrawnCard(dto.pendingDrawnCard())
                .specialVictoryYaku(dto.specialVictoryYaku())
                .gameMode(dto.gameMode())
                .captureRequired(dto.captureRequired())
                .turnIndex(dto.turnIndex())
                .scoreUser(dto.userScore())
                .scoreOpponent(dto.opponentScore())
                .status(dto.status())
                .startTime(dto.startTime())
                .endTime(dto.endTime())
                .build();
    }

    public static MoveDTO toDTO(Move move) {
        if (move == null) return null;
        return new MoveDTO(
                move.getPlayer(),
                move.getCardPlayed(),
                move.getCardTaken(),
                move.getTimestamp(),
                move.getScoreAfterMove()
        );
    }

    public static Move fromDTO(MoveDTO dto) {
        if (dto == null) {
            return null;
        }

        return Move.builder()
                .player(dto.player())
                .cardPlayed(dto.cardPlayed())
                .cardTaken(dto.cardTaken())
                .timestamp(dto.timestamp())
                .scoreAfterMove(dto.scoreAfterMove())
                .build();
    }

    private static List<String> safeList(List<String> cards) {
        return cards == null ? List.of() : cards.stream().filter(Objects::nonNull).toList();
    }
}
