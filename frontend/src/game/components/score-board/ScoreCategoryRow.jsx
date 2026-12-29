import React from "react";
import CardPreviewTrigger from "./CardPreviewTrigger";

export default function ScoreCategoryRow({ ownerLabel, categoryLabel, cards = [], densityClass = "regular" }) {
    const title = `${ownerLabel} - ${categoryLabel} (${cards.length})`;
    return <CardPreviewTrigger className="captured-row" title={title} cards={cards}>
            <span className="captured-label">{categoryLabel}<span className="captured-count">{cards.length}</span></span>
            <span className={`captured-cards ${densityClass}`}>
                {cards.map(card => <img key={card.id} src={card.image} alt={card.name || "Carta Hanafuda"} />)}
            </span>
    </CardPreviewTrigger>;
}
