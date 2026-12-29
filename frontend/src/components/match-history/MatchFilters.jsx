import React from "react";
import { Filter } from "lucide-react";

export default function MatchFilters({ filter, setFilter }) {
    return (
        <div className="filters-section">
            <div className="filter-buttons">
                <button
                    type="button"
                    className={`filter-btn ${filter === "all" ? "active" : ""}`}
                    onClick={() => setFilter("all")}
                >
                    <Filter className="filter-icon" />
                    Todas
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "won" ? "active" : ""}`}
                    onClick={() => setFilter("won")}
                >
                    {'\u{1F3C6}'} Vitórias
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "lost" ? "active" : ""}`}
                    onClick={() => setFilter("lost")}
                >
                    {'\u{1F494}'} Derrotas
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "drawn" ? "active" : ""}`}
                    onClick={() => setFilter("drawn")}
                >
                    {'\u{1F91D}'} Empates
                </button>
            </div>
        </div>
    );
}
