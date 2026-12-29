import React from "react";
import { Calendar } from "lucide-react";
import MatchItem from "./MatchItem";

export default function MatchList({ matches }) {
    return (
        <div className="matches-section">
            <h2 className="section-title">
                <Calendar className="section-icon" />
                Partidas Recentes ({matches.length})
            </h2>

            <div className="matches-list">
                {matches.map((match, index) => (
                    <MatchItem key={match.id} match={match} index={index} />
                ))}
            </div>

            {matches.length === 0 && (
                <div className="no-matches">
                    <div className="no-matches-icon">🎮</div>
                    <p>Nenhuma partida encontrada</p>
                    <span>Que tal jogar uma partida agora?</span>
                </div>
            )}
        </div>
    );
}
