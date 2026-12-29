import React from "react";

export default function MatchStats({ stats }) {
    return (
        <div className="stats-section">
            <div className="stats-grid">
                <div className="stat-card total-matches">
                    <div className="stat-icon">🎮</div>
                    <div className="stat-info">
                        <h3>Total de Partidas</h3>
                        <p className="stat-value">{stats.totalMatches}</p>
                    </div>
                </div>

                <div className="stat-card victories">
                    <div className="stat-icon">🏆</div>
                    <div className="stat-info">
                        <h3>Vitórias</h3>
                        <p className="stat-value">{stats.victories}</p>
                    </div>
                </div>

                <div className="stat-card defeats">
                    <div className="stat-icon">💔</div>
                    <div className="stat-info">
                        <h3>Derrotas</h3>
                        <p className="stat-value">{stats.defeats}</p>
                    </div>
                </div>

                <div className="stat-card win-rate">
                    <div className="stat-icon">📊</div>
                    <div className="stat-info">
                        <h3>Taxa de Vitória</h3>
                        <p className="stat-value">{stats.winRate}%</p>
                    </div>
                </div>

                <div className="stat-card total-points">
                    <div className="stat-icon">⭐</div>
                    <div className="stat-info">
                        <h3>Pontos Totais</h3>
                        <p className="stat-value">{stats.totalPoints}</p>
                    </div>
                </div>

                <div className="stat-card avg-score">
                    <div className="stat-icon">🎯</div>
                    <div className="stat-info">
                        <h3>Pontuação Média</h3>
                        <p className="stat-value">{stats.averageScore}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

