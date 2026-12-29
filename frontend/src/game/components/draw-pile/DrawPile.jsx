import React from "react";
import Card from "../card/Card";
import cardBack from "../../assets/cards/versoCartaHanafuda.png";
import "./DrawPile.css";

export default function DrawPile({ cardsRemaining = 0, onDraw, disabled = false }) {
    return (
        <div className="draw-pile">
            <button className="draw-button" onClick={onDraw} disabled={disabled || cardsRemaining === 0}>
                <Card image={cardBack} isBack size="small" alt="Monte de compra" />
                <div className="draw-count">{cardsRemaining}</div>
            </button>
            <div className="draw-label">Comprar carta</div>
        </div>
    );
}
