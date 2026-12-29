import React from "react";
import { Calendar } from "lucide-react";

export default function MatchItem({ match, index }) {
    const getResultIcon = (result) => {
        switch (result) {
            case "WIN":
                return "🏆";
            case "LOSS":
                return "💔";
            case "DRAW":
                return "🤝";
            default:
                return "❓";
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("pt-BR");
    };

    const formatTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    };

    const formatDuration = (start, end) => {
        const startTime = new Date(start);
        const endTime = new Date(end);
        const diffMs = endTime - startTime;
        const minutes = Math.floor(diffMs / 60000);
        const seconds = Math.floor((diffMs % 60000) / 1000);
        return `${minutes}m ${seconds}s`;
    };

    return (
        <div
            className={`match-card ${match.result.toLowerCase()}`}
            style={{ animationDelay: `${index * 0.1}s` }}
        >
            <div className="match-result">
                <div className="result-icon">{getResultIcon(match.result)}</div>
                <div className="result-text">
                    {match.result === "WIN"
                        ? "Vitória"
                        : match.result === "LOSS"
                            ? "Derrota"
                            : "Empate"}
                </div>
            </div>

            <div className="match-opponent">
                <div className="opponent-info">
                    <span className="opponent-name">{match.opponentName}</span>
                </div>
            </div>

            <div className="match-score">
                <div className="score-display">
                    <span className="player-score">{match.scoreObtained}</span>
                    <span className="score-separator">×</span>
                    <span className="opponent-score">{match.scoreOpponent}</span>
                </div>
            </div>

            <div className="match-details">
                <div className="match-date">
                    <Calendar className="detail-icon" />
                    {formatDate(match.startTime)}
                </div>
                <div className="match-time">🕐 {formatTime(match.startTime)}</div>
                <div className="match-duration">⏱️ {formatDuration(match.startTime, match.endTime)}</div>
            </div>
        </div>
    );
}

