import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin-navbar/AdminNavbar";
import useAuthStore from "../../zustand/auth/auth";
import useAdminStore from "../../zustand/admin/admin";
import Loading from "../../components/loading/Loading";
import "./AdminDashboard.css";

const MODE_OPTIONS = [
    { value: "ALL", label: "Todas" },
    { value: "PLAYER_VS_AI", label: "Player vs IA" },
    { value: "AI_VS_AI", label: "IA vs IA" },
];

const MODE_LABEL = {
    PLAYER_VS_AI: "Player vs IA",
    AI_VS_AI: "IA vs IA",
};

const SIMULATION_ALGORITHMS = [
    { value: "GREEDY_PLAYER", label: "Greedy" },
    { value: "DEFENSIVE_GREEDY_PLAYER", label: "Defensive Greedy" },
    { value: "SHIKO_GREEDY_PLAYER", label: "Shiko Greedy" },
    { value: "NANATAN_GREEDY_PLAYER", label: "Nanatan Greedy" },
    { value: "SHIKO_NANATAN_GREEDY_PLAYER", label: "Shiko-Nanatan Greedy" },
    { value: "ADAPTIVE_GREEDY_PLAYER", label: "Adaptive Greedy" },
    { value: "EXPECTI_MINIMAX_PLAYER", label: "Expectiminimax" },
    { value: "YAKU_EXPECTI_MINIMAX_PLAYER", label: "Yaku Expectiminimax" },
    { value: "MCTS_PLAYER", label: "MCTS" },
    { value: "IS_MCTS_PLAYER", label: "IS-MCTS" },
];

const ALGORITHM_LABEL = {
    GREEDY_PLAYER: "Greedy",
    DEFENSIVE_GREEDY_PLAYER: "Defensive Greedy",
    SHIKO_GREEDY_PLAYER: "Shiko Greedy",
    NANATAN_GREEDY_PLAYER: "Nanatan Greedy",
    SHIKO_NANATAN_GREEDY_PLAYER: "Shiko-Nanatan Greedy",
    ADAPTIVE_GREEDY_PLAYER: "Adaptive Greedy",
    EXPECTI_MINIMAX_PLAYER: "Expectiminimax",
    YAKU_EXPECTI_MINIMAX_PLAYER: "Yaku Expectiminimax",
    MCTS_PLAYER: "MCTS",
    IS_MCTS_PLAYER: "IS-MCTS",
    RANDOM_PLAYER: "Random (legado)",
};

const TERMINATION_REASON_LABEL = {
    SPECIAL_VICTORY: "Vitoria especial",
    HANDS_EXHAUSTED: "Maos esgotadas",
    MAX_TURNS: "Limite de turnos",
    NO_LEGAL_MOVE: "Sem jogada legal",
    INVALID_MOVE: "Jogada invalida",
};

function formatNumber(value, digits = 1) {
    return Number.isFinite(value) ? value.toFixed(digits) : "-";
}

function formatPercent(value) {
    return Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : "-";
}

function formatRate(value) {
    return Number.isFinite(value) ? `${value.toFixed(1)}%` : "-";
}

function formatDuration(seconds) {
    if (!Number.isFinite(seconds)) {
        return "-";
    }

    const rounded = Math.round(seconds);
    const minutes = Math.floor(rounded / 60);
    const rest = rounded % 60;
    return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

function formatDate(value) {
    return value ? new Date(value).toLocaleString("pt-BR") : "-";
}

function normalizeMode(mode) {
    return mode === "AI_VS_AI" ? "AI_VS_AI" : "PLAYER_VS_AI";
}

function algorithmLabel(value) {
    return ALGORITHM_LABEL[value] || value || "-";
}

function terminationReasonLabel(value) {
    return TERMINATION_REASON_LABEL[value] || value || "-";
}

function sideLabel(match, side) {
    const isAiVsAi = normalizeMode(match?.gameMode) === "AI_VS_AI";
    const prefix = isAiVsAi
        ? (side === "player" ? "IA 1" : "IA 2")
        : (side === "player" ? "Jogador" : "IA");
    const name = side === "player" ? match?.playerName : match?.opponentName;
    return name ? `${prefix}: ${name}` : prefix;
}

export default function AdminDashboard() {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const {
        overview,
        aiInsights,
        modeStats,
        recentMatches,
        simulationResult,
        simulationLoading,
        simulationError,
        loading,
        error,
        fetchDashboard,
        runAiVsAiSimulation,
        clearSimulationResult,
    } = useAdminStore();
    const [selectedMode, setSelectedMode] = useState("ALL");
    const [simulationForm, setSimulationForm] = useState({
        playerOneAlgorithm: "GREEDY_PLAYER",
        playerTwoAlgorithm: "MCTS_PLAYER",
        matches: 50,
        maxTurns: 24,
        counterbalanceSeats: true,
        balancedDeals: true,
        persistMatches: false,
        dealSeed: "",
    });
    const [simulationModalOpen, setSimulationModalOpen] = useState(false);

    useEffect(() => {
        if (!user) {
            return;
        }

        if (!['ADMIN', 'ADMIN_PLAYER'].includes(user?.role)) {
            navigate("/home");
            return;
        }

        fetchDashboard(60);
    }, [user, navigate, fetchDashboard]);

    const visibleModes = useMemo(() => {
        const modes = Array.isArray(modeStats) ? modeStats : [];
        return selectedMode === "ALL" ? modes : modes.filter((item) => item.mode === selectedMode);
    }, [modeStats, selectedMode]);

    const visibleInsights = useMemo(() => {
        const insights = Array.isArray(aiInsights) ? aiInsights : [];
        return selectedMode === "ALL" ? insights : insights.filter((item) => item.mode === selectedMode);
    }, [aiInsights, selectedMode]);

    const visibleMatches = useMemo(() => {
        const matches = Array.isArray(recentMatches) ? recentMatches : [];
        if (selectedMode === "ALL") {
            return matches;
        }
        return matches.filter((match) => normalizeMode(match.gameMode) === selectedMode);
    }, [recentMatches, selectedMode]);

    const totals = useMemo(() => {
        const modes = visibleModes;
        const totalMatches = modes.reduce((sum, item) => sum + (item.totalMatches || 0), 0);
        const finishedMatches = modes.reduce((sum, item) => sum + (item.finishedMatches || 0), 0);
        const activeMatches = modes.reduce((sum, item) => sum + (item.activeMatches || 0), 0);
        const opponentWins = modes.reduce((sum, item) => sum + (item.opponentSideWins || 0), 0);
        const modesWithOpponentScore = modes.filter((item) => Number.isFinite(item.avgOpponentScore));
        const avgOpponentScore = modesWithOpponentScore.length
            ? modesWithOpponentScore.reduce((sum, item) => sum + item.avgOpponentScore, 0) / modesWithOpponentScore.length
            : null;

        return {
            totalMatches,
            finishedMatches,
            activeMatches,
            opponentWins,
            avgOpponentScore: Number.isFinite(avgOpponentScore) ? avgOpponentScore : null,
        };
    }, [visibleModes]);

    const topWinner = visibleInsights[0] || null;
    const topScorer = [...visibleInsights]
        .sort((a, b) => (b.avgOpponentScore || 0) - (a.avgOpponentScore || 0))[0] || null;
    const mostPlayed = [...visibleInsights]
        .sort((a, b) => (b.totalMatches || 0) - (a.totalMatches || 0))[0] || null;

    const handleSimulationChange = (event) => {
        const { name, value, type, checked } = event.target;
        setSimulationForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleRunSimulation = async (event) => {
        event.preventDefault();
        const payload = {
            ...simulationForm,
            matches: Number(simulationForm.matches),
            maxTurns: Number(simulationForm.maxTurns),
            dealSeed: simulationForm.dealSeed === "" ? null : Number(simulationForm.dealSeed),
        };
        await runAiVsAiSimulation(payload);
        setSimulationModalOpen(true);
        if (payload.persistMatches) {
            fetchDashboard(60);
        }
    };

    const closeSimulationModal = () => {
        setSimulationModalOpen(false);
        clearSimulationResult();
    };

    if (!user) {
        return <Loading />;
    }

    if (loading && !overview) {
        return <Loading />;
    }

    return (
        <div className="admin-dashboard">
            <AdminNavbar />

            <main className="admin-container">
                <section className="admin-hero">
                    <div>
                        <span className="admin-kicker">Analytics reais</span>
                        <h1>Painel Administrativo</h1>
                        <p>BI de partidas persistidas, algoritmos de IA, pontuacao e atividade recente.</p>
                    </div>
                    <div className="admin-mode-tabs" aria-label="Filtro de modalidade">
                        {MODE_OPTIONS.map((option) => (
                            <button
                                type="button"
                                key={option.value}
                                className={selectedMode === option.value ? "active" : ""}
                                onClick={() => setSelectedMode(option.value)}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </section>

                {error && <div className="admin-error" role="alert">
                    Erro ao carregar dados: {error}
                    <button type="button" onClick={() => fetchDashboard(60)}>Tentar novamente</button>
                </div>}

                <section className="admin-metric-grid">
                    <article className="admin-metric-card featured">
                        <span>Total de partidas</span>
                        <strong>{selectedMode === "ALL" ? overview?.totalMatches ?? "-" : totals.totalMatches}</strong>
                        <small>{selectedMode === "ALL" ? "Todas as modalidades" : MODE_LABEL[selectedMode]}</small>
                    </article>
                    <article className="admin-metric-card">
                        <span>Concluidas</span>
                        <strong>{selectedMode === "ALL" ? overview?.finishedMatches ?? "-" : totals.finishedMatches}</strong>
                        <small>{selectedMode === "ALL" ? `${overview?.activeMatches ?? 0} ativas` : `${totals.activeMatches} ativas`}</small>
                    </article>
                    <article className="admin-metric-card">
                        <span>Vitorias da IA</span>
                        <strong>{totals.opponentWins}</strong>
                        <small>Do lado oponente registrado</small>
                    </article>
                    <article className="admin-metric-card">
                        <span>Media pontos IA</span>
                        <strong>{formatNumber(selectedMode === "ALL" ? overview?.avgScoreOpponent : totals.avgOpponentScore)}</strong>
                        <small>Partidas finalizadas</small>
                    </article>
                    <article className="admin-metric-card">
                        <span>Duracao media</span>
                        <strong>{formatDuration(overview?.avgDurationSeconds)}</strong>
                        <small>Ultima: {formatDate(overview?.lastMatchStartTime)}</small>
                    </article>
                </section>

                <section className="admin-bi-grid">
                    <article className="admin-insight-card winner">
                        <span>IA com melhor taxa de vitoria</span>
                        <strong>{topWinner ? algorithmLabel(topWinner.algorithmType) : "-"}</strong>
                        <p>{topWinner ? `${topWinner.opponentName} venceu ${formatPercent(topWinner.opponentWinRate)} das partidas.` : "Sem dados finalizados para esta modalidade."}</p>
                    </article>
                    <article className="admin-insight-card score">
                        <span>IA com maior media de pontos</span>
                        <strong>{topScorer ? algorithmLabel(topScorer.algorithmType) : "-"}</strong>
                        <p>{topScorer ? `${formatNumber(topScorer.avgOpponentScore)} pontos medios, melhor placar ${topScorer.bestOpponentScore ?? "-"}.` : "Sem pontuacao registrada."}</p>
                    </article>
                    <article className="admin-insight-card volume">
                        <span>IA mais enfrentada</span>
                        <strong>{mostPlayed ? algorithmLabel(mostPlayed.algorithmType) : "-"}</strong>
                        <p>{mostPlayed ? `${mostPlayed.totalMatches} partidas registradas contra ${mostPlayed.opponentName}.` : "Sem partidas registradas."}</p>
                    </article>
                </section>

                <section className="admin-section simulation-section">
                    <div className="admin-section-title">
                        <div>
                            <h2>Simulador IA vs IA</h2>
                            <p>Executa partidas em lote diretamente no servidor, sem abrir a interface do jogo.</p>
                        </div>
                    </div>
                    <form className="simulation-card" onSubmit={handleRunSimulation}>
                        <label>
                            IA 1
                            <select
                                name="playerOneAlgorithm"
                                value={simulationForm.playerOneAlgorithm}
                                onChange={handleSimulationChange}
                            >
                                {SIMULATION_ALGORITHMS.map((algorithm) => (
                                    <option key={algorithm.value} value={algorithm.value}>{algorithm.label}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            IA 2
                            <select
                                name="playerTwoAlgorithm"
                                value={simulationForm.playerTwoAlgorithm}
                                onChange={handleSimulationChange}
                            >
                                {SIMULATION_ALGORITHMS.map((algorithm) => (
                                    <option key={algorithm.value} value={algorithm.value}>{algorithm.label}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Partidas
                            <input
                                type="number"
                                name="matches"
                                min="1"
                                max="500"
                                value={simulationForm.matches}
                                onChange={handleSimulationChange}
                            />
                        </label>
                        <label>
                            Turnos max.
                            <input
                                type="number"
                                name="maxTurns"
                                min="2"
                                max="120"
                                value={simulationForm.maxTurns}
                                onChange={handleSimulationChange}
                            />
                        </label>
                        <label>
                            Semente da distribuicao
                            <input
                                type="number"
                                name="dealSeed"
                                min="0"
                                step="1"
                                placeholder="Gerada automaticamente"
                                value={simulationForm.dealSeed}
                                onChange={handleSimulationChange}
                            />
                        </label>
                        <label className="simulation-checkbox">
                            <input
                                type="checkbox"
                                name="counterbalanceSeats"
                                checked={simulationForm.counterbalanceSeats}
                                onChange={handleSimulationChange}
                            />
                            Balancear posições
                        </label>
                        <label className="simulation-checkbox">
                            <input
                                type="checkbox"
                                name="balancedDeals"
                                checked={simulationForm.balancedDeals}
                                onChange={handleSimulationChange}
                            />
                            Balancear cartas
                        </label>
                        <label className="simulation-checkbox">
                            <input
                                type="checkbox"
                                name="persistMatches"
                                checked={simulationForm.persistMatches}
                                onChange={handleSimulationChange}
                            />
                            Salvar partidas no histórico
                        </label>
                        <button type="submit" disabled={simulationLoading}>
                            {simulationLoading ? "Executando..." : "Executar simulações"}
                        </button>
                    </form>
                    {simulationError && <div className="admin-error simulation-error">Erro na simulação: {simulationError}</div>}
                </section>

                <section className="admin-section">
                    <div className="admin-section-title">
                        <h2>Comparativo por modalidade</h2>
                        <p>Separacao entre Player vs IA e IA vs IA. Sem dados mockados.</p>
                    </div>
                    <div className="admin-mode-grid">
                        {visibleModes.map((mode) => (
                            <article className="admin-mode-card" key={mode.mode}>
                                <header>
                                    <strong>{MODE_LABEL[mode.mode] || mode.mode}</strong>
                                    <span>{mode.finishedMatches} finalizadas</span>
                                </header>
                                <div className="mode-bars">
                                    <span style={{ "--bar": `${Math.min(100, (mode.opponentSideWins / Math.max(1, mode.finishedMatches)) * 100)}%` }}>
                                        Vitorias IA <strong>{mode.opponentSideWins}</strong>
                                    </span>
                                    <span style={{ "--bar": `${Math.min(100, (mode.userSideWins / Math.max(1, mode.finishedMatches)) * 100)}%` }}>
                                        Vitorias lado 1 <strong>{mode.userSideWins}</strong>
                                    </span>
                                    <span style={{ "--bar": `${Math.min(100, (mode.draws / Math.max(1, mode.finishedMatches)) * 100)}%` }}>
                                        Empates <strong>{mode.draws}</strong>
                                    </span>
                                </div>
                                <footer>
                                    <span>Media IA: {formatNumber(mode.avgOpponentScore)}</span>
                                    <span>Total medio: {formatNumber(mode.avgTotalScore)}</span>
                                    <span>Tempo: {formatDuration(mode.avgDurationSeconds)}</span>
                                </footer>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="admin-section">
                    <div className="admin-section-title">
                        <h2>Ranking de algoritmos</h2>
                        <p>Ordenado por taxa de vitoria do lado da IA oponente.</p>
                    </div>
                    <div className="admin-table-wrap">
                        <div className="admin-table algorithm-table">
                            <div className="admin-table-header">
                                <span>Modo</span>
                                <span>Algoritmo</span>
                                <span>Oponente</span>
                                <span>Partidas</span>
                                <span>Vitorias IA</span>
                                <span>Taxa IA</span>
                                <span>Media IA</span>
                                <span>Dif. media</span>
                            </div>
                            {visibleInsights.length ? (
                                visibleInsights.map((row) => (
                                    <div className="admin-table-row" key={`${row.mode}-${row.algorithmType}-${row.opponentName}`}>
                                        <span>{MODE_LABEL[row.mode] || row.mode}</span>
                                        <span>{algorithmLabel(row.algorithmType)}</span>
                                        <span>{row.opponentName}</span>
                                        <span>{row.totalMatches}</span>
                                        <span>{row.opponentWins}</span>
                                        <span>{formatPercent(row.opponentWinRate)}</span>
                                        <span>{formatNumber(row.avgOpponentScore)}</span>
                                        <span>{formatNumber(row.avgScoreDiff)}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="admin-table-empty">Sem dados reais para esta modalidade.</div>
                            )}
                        </div>
                    </div>
                </section>

                <section className="admin-section">
                    <div className="admin-section-title">
                        <h2>Partidas recentes</h2>
                        <p>Lista filtrada pela modalidade selecionada.</p>
                    </div>
                    <div className="admin-table-wrap">
                        <div className="admin-table recent-table">
                            <div className="admin-table-header">
                                <span>ID</span>
                                <span>Lado 1</span>
                                <span>Lado 2</span>
                                <span>Modo</span>
                                <span>Fase</span>
                                <span>Baralho</span>
                                <span>Resultado</span>
                                <span>Score</span>
                                <span>Inicio</span>
                            </div>
                            {visibleMatches.length ? (
                                visibleMatches.map((match) => (
                                    <div className="admin-table-row" key={match.matchId}>
                                        <span>#{match.matchId}</span>
                                        <span>{sideLabel(match, "player")}</span>
                                        <span>{sideLabel(match, "opponent")}</span>
                                        <span>{MODE_LABEL[normalizeMode(match.gameMode)]}</span>
                                        <span>{match.turnPhase || "-"}</span>
                                        <span>{Number.isFinite(match.drawPileSize) ? match.drawPileSize : "-"}</span>
                                        <span className={`result-${match.result?.toLowerCase() || "active"}`}>
                                            {match.result || "ATIVA"}
                                        </span>
                                        <span>{match.scoreObtained} x {match.scoreOpponent}</span>
                                        <span>{formatDate(match.startTime)}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="admin-table-empty">Sem partidas reais recentes para esta modalidade.</div>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            {simulationModalOpen && simulationResult && (
                <div className="simulation-modal-backdrop" role="presentation" onClick={closeSimulationModal}>
                    <div className="simulation-modal" role="dialog" aria-modal="true" aria-labelledby="simulation-title" onClick={(event) => event.stopPropagation()}>
                        <header>
                            <span>Simulação concluída</span>
                            <button type="button" onClick={closeSimulationModal} aria-label="Fechar resultado">×</button>
                        </header>
                        <h2 id="simulation-title">
                            {algorithmLabel(simulationResult.playerOne?.algorithm)} vs {algorithmLabel(simulationResult.playerTwo?.algorithm)}
                        </h2>
                        <p className="simulation-summary">
                            {simulationResult.completedMatches} partidas executadas em {simulationResult.elapsedMillis} ms.
                            {simulationResult.counterbalancedSeats ? " As posições foram alternadas entre as IAs." : " As posições não foram alternadas."}
                            {simulationResult.balancedDeals ? " As cartas iniciais foram balanceadas por potencial." : " A distribuição de cartas foi aleatória simples."}
                            {simulationResult.persistedMatches ? " As partidas foram salvas no histórico." : " Resultado apenas agregado, sem salvar partidas."}
                        </p>
                        <div className="simulation-result-grid">
                            {[simulationResult.playerOne, simulationResult.playerTwo].map((player, index) => (
                                <article className="simulation-result-card" key={`${player.algorithm}-${index}`}>
                                    <span>{index === 0 ? "IA 1" : "IA 2"}</span>
                                    <strong>{algorithmLabel(player.algorithm)}</strong>
                                    <div>
                                        <small>Vitórias</small>
                                        <b>{player.wins}</b>
                                    </div>
                                    <div>
                                        <small>Taxa</small>
                                        <b>{formatRate(player.winRate)}</b>
                                    </div>
                                    <div>
                                        <small>Pontuação média</small>
                                        <b>{formatNumber(player.averageScore)}</b>
                                    </div>
                                    <div>
                                        <small>Melhor pontuação</small>
                                        <b>{player.bestScore}</b>
                                    </div>
                                </article>
                            ))}
                        </div>
                        <footer>
                            <span>Semente das distribuicoes: {simulationResult.dealSeed}</span>
                            <span>Empates: {simulationResult.playerOne?.draws ?? 0}</span>
                            {Object.entries(simulationResult.terminationReasons || {}).map(([reason, count]) => (
                                <span key={reason}>{terminationReasonLabel(reason)}: {count}</span>
                            ))}
                            <span>Diferença média IA 1 - IA 2: {formatNumber(simulationResult.averageScoreDifference)}</span>
                        </footer>
                    </div>
                </div>
            )}
        </div>
    );
}
