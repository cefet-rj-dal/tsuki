import React from "react";
import CardPreviewTrigger from "./CardPreviewTrigger";

export default function YakuChip({ ownerLabel, yaku, capturedCards = [] }) {
    const ids = new Set(yaku?.cardIds || []);
    const cards = capturedCards.filter(card => ids.has(card.id));
    return <CardPreviewTrigger className="yaku-chip" cards={cards}
        title={`${ownerLabel} - ${yaku.name} (${yaku.points} pts)`}>
            {yaku.name}<strong>{yaku.points}</strong>
    </CardPreviewTrigger>;
}
