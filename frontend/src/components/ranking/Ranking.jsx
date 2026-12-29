import React, { useEffect, useMemo, useState } from "react";
import RankingCard from "../ranking-cards/RankingCard";
import sakura from "../../images/sakura-icon.png";
import "./Ranking.css";
import useScoreStore from "../../zustand/score/score";
import useUserStore from "../../zustand/user/user";
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";

export default function Ranking() {
    const { scores, victoryRanking, fetchRanking, fetchVictoryRanking } = useScoreStore();
    const { user } = useUserStore();
    const [rankingMode, setRankingMode] = useState("score");

    useEffect(() => {
        fetchRanking();
        fetchVictoryRanking();
    }, [fetchRanking, fetchVictoryRanking]);

    const rankingConfig = useMemo(() => {
        if (rankingMode === "wins") {
            const list = [...victoryRanking]
                .filter((player) => player.userName !== "admin")
                .sort((a, b) => {
                    const victoryDiff = (b.victories || 0) - (a.victories || 0);
                    if (victoryDiff !== 0) {
                        return victoryDiff;
                    }
                    return a.userName.localeCompare(b.userName);
                })
                .map((player) => ({
                    userName: player.userName,
                    imgName: player.imgName,
                    score: player.victories || 0,
                }));

            return {
                title: "Ranking de vitórias",
                subtitle: "Ordenado pelo total de partidas vencidas",
                list,
                metricLabel: "vitórias",
                toggleLabel: "Pontos",
                toggleIcon: <KeyboardArrowLeftIcon />,
                nextMode: "score",
            };
        }

        const list = [...scores]
            .filter((player) => player.userName !== "admin")
            .sort((a, b) => (b.score || 0) - (a.score || 0))
            .map((player) => ({
                ...player,
                score: player.score || 0,
            }));

        return {
            title: "Ranking",
            subtitle: "Ordenado pela pontuação acumulada",
            list,
            metricLabel: "pontos",
            toggleLabel: "Vitórias",
            toggleIcon: <KeyboardArrowRightIcon />,
            nextMode: "wins",
        };
    }, [rankingMode, scores, victoryRanking]);

    if (!user?.userName) {
        return <div>Carregando...</div>;
    }

    const currentUser = user.userName;
    const currentPlayerRank = rankingConfig.list.findIndex((p) => p.userName === currentUser) + 1;
    const currentPlayer = rankingConfig.list.find((p) => p.userName === currentUser);

    return (
        <div className="ranking-container">
            <div className="ranking-header" data-tour="ranking">
                <h1 className="ranking-title">
                    <img className="ranking-sakura" src={sakura} alt="" aria-hidden="true" />
                    {rankingConfig.title}
                    <img className="ranking-sakura" src={sakura} alt="" aria-hidden="true" />
                </h1>
                <button
                    type="button"
                    className="ranking-toggle-button"
                    onClick={() => setRankingMode(rankingConfig.nextMode)}
                    aria-label={`Alternar para ranking de ${rankingMode === "score" ? "vitórias" : "pontos"}`}
                    title={`Alternar para ranking de ${rankingMode === "score" ? "vitórias" : "pontos"}`}
                >
                    {rankingConfig.toggleIcon}
                </button>
            </div>
            <p className="ranking-subtitle">{rankingConfig.subtitle}</p>

            <div className="ranking-list">
                {rankingConfig.list.map((player, index) => (
                    <RankingCard
                        key={player.userName}
                        player={player}
                        rank={index + 1}
                        highlight={player.userName === currentUser}
                        metricLabel={rankingConfig.metricLabel}
                    />
                ))}
            </div>

            {currentPlayer && (
                <div className="ranking-current-user">
                    <h4 className="your-position-title">Sua posição</h4>
                    <RankingCard
                        key={`${currentPlayer.userName}-bottom-highlight`}
                        player={currentPlayer}
                        rank={currentPlayerRank}
                        highlight
                        variant="current"
                        metricLabel={rankingConfig.metricLabel}
                    />
                </div>
            )}
        </div>
    );
}
