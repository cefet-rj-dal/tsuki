import React, { useEffect, useState } from "react";
import { Tooltip, useMediaQuery } from "@mui/material";
import CardDetailsDialog from "./CardDetailsDialog";

export default function CardPreviewTrigger({ title, cards, className, children }) {
    const hoverPreview = useMediaQuery("(min-width: 1101px) and (min-height: 601px) and (hover: hover) and (pointer: fine)");
    const [open, setOpen] = useState(false);
    useEffect(() => setOpen(false), [hoverPreview]);

    const trigger = (
        <button type="button" className={className} disabled={!cards.length}
            aria-label={title} aria-haspopup={hoverPreview ? undefined : "dialog"}
            onClick={hoverPreview ? undefined : () => setOpen(true)}>
            {children}
        </button>
    );

    if (hoverPreview) {
        return <Tooltip describeChild placement="left" enterDelay={100} leaveDelay={120}
            disableTouchListener
            title={cards.length ? <>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
                <div className="capture-detail-grid">
                    {cards.map(card => <img key={card.id} src={card.image} alt={card.name || "Carta Hanafuda"} />)}
                </div>
            </> : ""}
            componentsProps={{ tooltip: { sx: {
                width: 320, maxWidth: "calc(100vw - 24px)", maxHeight: "calc(100dvh - 24px)",
                overflowY: "auto", backgroundColor: "#fffdf9", color: "#2f2f2f",
                border: "1px solid rgba(0,0,0,.18)", borderRadius: "10px", padding: "10px",
                boxShadow: "0 10px 22px rgba(0,0,0,.24)", fontSize: "12px",
            } } }}>
            {trigger}
        </Tooltip>;
    }

    return <>
        {trigger}
        <CardDetailsDialog open={open} onClose={() => setOpen(false)} title={title} cards={cards} />
    </>;
}
