import React from "react";
import { useMediaQuery } from "@mui/material";
import Card from "../card/Card";
import cardBack from "../../assets/cards/versoCartaHanafuda.png";
import "./Hand.css";

export default function Hand({
    cards = [],
    selectedCard = null,
    onCardClick,
    onCardDragStart,
    onCardDragEnd,
    draggingCardId = null,
    isOpponent = false,
    revealCards = false,
    label,
}) {
    const shouldHideCards = isOpponent && !revealCards;
    const canDrag = useMediaQuery("(hover: hover) and (pointer: fine)");

    return (
        <div className={`hand ${isOpponent ? "opponent" : "player"}`} data-tour={isOpponent ? undefined : "player-hand"}>
            {label ? <div className="hand-label">{label}</div> : null}
            <div className="hand-cards">
                {cards.map((card) => (
                    <Card
                        key={card.id}
                        image={shouldHideCards ? cardBack : card.image}
                        onClick={isOpponent ? undefined : () => onCardClick?.(card)}
                        draggable={!isOpponent && canDrag}
                        onDragStart={
                            isOpponent
                                ? undefined
                                : (event) => onCardDragStart?.(card, event)
                        }
                        onDragEnd={isOpponent ? undefined : onCardDragEnd}
                        isSelected={!isOpponent && selectedCard?.id === card.id}
                        isDragging={!isOpponent && draggingCardId === card.id}
                        size={isOpponent ? "small" : "normal"}
                        isBack={shouldHideCards}
                        alt={card.name || "Hanafuda card"}
                    />
                ))}
            </div>
        </div>
    );
}
