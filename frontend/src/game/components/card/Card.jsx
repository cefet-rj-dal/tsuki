import React from "react";
import cardBack from "../../assets/cards/versoCartaHanafuda.png";
import "./Card.css";

export default function Card({
    image,
    card,
    onClick,
    draggable = false,
    onDragStart,
    onDragEnd,
    size = "normal",
    isBack = false,
    faceDown = false,
    isSelected = false,
    isDragging = false,
    selected = false,
    alt = "Hanafuda card",
}) {
    const resolvedImage = image || card?.image || null;
    const showBack = isBack || faceDown || !resolvedImage;

    const classes = [
        "hanafuda-card",
        size === "small" ? "small" : "normal",
        onClick ? "clickable" : "",
        (isSelected || selected) ? "selected" : "",
        isDragging ? "dragging" : "",
        showBack ? "back" : "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            className={classes}
            onClick={onClick}
            draggable={draggable}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
        >
            {showBack ? (
                <img src={cardBack} alt="Carta virada" draggable={false} />
            ) : (
                <img src={resolvedImage} alt={alt} draggable={false} />
            )}
        </div>
    );
}
