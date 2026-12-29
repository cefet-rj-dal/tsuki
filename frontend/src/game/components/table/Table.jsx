import React from "react";
import Card from "../card/Card";
import "./Table.css";

export default function Table({
    tableCards = [],
    highlightedCards = [],
    onTableCardClick,
    onEmptyClick,
    onTableDragOver,
    onTableDrop,
    onTableCardDrop,
    onTableCardDragOver,
    isDraggingCard = false,
}) {
    return (
        <div className="game-table">
            <div
                className={`table-inner ${isDraggingCard ? "drag-active" : ""}`}
                onClick={onEmptyClick}
                onDragOver={onTableDragOver}
                onDrop={onTableDrop}
            >
                <div className="table-cards" data-tour="table"
                    style={{ '--table-columns': Math.max(4, Math.ceil(tableCards.length / 2)) }}>
                    {tableCards.map((card) => (
                        <div
                            key={card.id}
                            className={`table-card ${highlightedCards.includes(card.id) ? "highlighted" : ""}`}
                            onClick={(event) => event.stopPropagation()}
                            onDragOver={onTableCardDragOver}
                            onDrop={(event) => onTableCardDrop?.(card, event)}
                        >
                            <Card
                                image={card.image}
                                onClick={onTableCardClick ? () => onTableCardClick(card) : undefined}
                                size="normal"
                                alt={card.name || "Hanafuda card"}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
