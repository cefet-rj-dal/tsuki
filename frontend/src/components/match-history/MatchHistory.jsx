import React, { useEffect, useMemo } from "react";
import MatchStats from "./MatchStats";
import MatchFilters from "./MatchFilters";
import MatchList from "./MatchList";
import "./MatchHistory.css";
import useAuthStore from "../../zustand/auth/auth";
import { useMatchStore } from "../../zustand/match/match";
import useScoreStore from "../../zustand/score/score";

export default function MatchHistory() {
    const { user } = useAuthStore();

    const { matches, loading, error, filter, fetchMatches, setFilter } =
        useMatchStore();

    const { fetchUserScore, currentUserScore } = useScoreStore();

    // Carrega partidas e score do usuário ao montar
    useEffect(() => {
        if (!user?.userName) return;

        const loadData = async () => {
            try {
                // Sempre carregamos todas as partidas inicialmente
                await fetchMatches("all");
                await fetchUserScore();
            } catch (err) {
                console.error("Erro ao carregar dados do usuário:", err);
            }
        };

        loadData();
    }, [user]);

    // Atualiza filter e dispara fetch apenas para a lista de partidas
    const handleFilterChange = async (newFilter) => {
        setFilter(newFilter);
        if (!user?.userName) return;

        await fetchMatches(newFilter);
    };

    // Estatísticas sempre baseadas em todas as partidas carregadas
    const stats = useMemo(() => {
        const totalMatches = matches.length;
        const victories = matches.filter((m) => m.result === "WIN").length;
        const defeats = matches.filter((m) => m.result === "LOSS").length;
        const draws = matches.filter((m) => m.result === "DRAW").length;
        const winRate = totalMatches
            ? ((victories / totalMatches) * 100).toFixed(1)
            : 0;
        const totalPoints = currentUserScore?.score || 0;
        const averageScore = totalMatches
            ? Math.round(totalPoints / totalMatches)
            : 0;

        return { totalMatches, victories, defeats, draws, winRate, totalPoints, averageScore };
    }, [matches, currentUserScore]);

    if (loading) return <div>Carregando histórico de partidas...</div>;
    if (error) return <div>Erro ao carregar partidas: {error}</div>;

    return (
        <div className="match-history">
            <h1 className="match-history-title">Histórico de Partidas</h1>

            <div className="history-content">
                <MatchStats stats={stats} />
                <MatchFilters filter={filter} setFilter={handleFilterChange} />
                <MatchList matches={matches} />
            </div>
        </div>
    );
}
