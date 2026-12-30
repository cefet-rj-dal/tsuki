import React, { useState } from "react";
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, useMediaQuery } from "@mui/material";
import GameGuide from "../../../components/game-guide/GameGuide";
import ScoreCategoryRow from "./ScoreCategoryRow";
import YakuChip from "./YakuChip";
import { cardCategory } from "../../utils/scoring";
import "./ScoreBoard.css";

export default function ScoreBoard({
    playerScore = 0,
    opponentScore = 0,
    playerCaptured = [],
    opponentCaptured = [],
    playerYaku = [],
    opponentYaku = [],
    playerName = "Voce",
    opponentName = "Adversario",
}) {
    const compact = useMediaQuery("(max-width: 1100px), (max-height: 600px)");
    const [open, setOpen] = useState(false);
    const groupByType = (cards) => {
        const groups = { hikari: [], tane: [], tanzaku: [], kasu: [] };
        for (const card of cards) {
            const category = cardCategory(card);
            if (groups[category]) groups[category].push(card);
        }
        return groups;
    };

    const cpuGroups = groupByType(opponentCaptured);
    const playerGroups = groupByType(playerCaptured);
    const categories = [
        { key: "hikari", label: "Hikari" },
        { key: "tane", label: "Tane" },
        { key: "tanzaku", label: "Tanzaku" },
        { key: "kasu", label: "Kasu" },
    ];

    const getDensityClass = (length) => {
        if (length > 8) return "dense";
        if (length > 5) return "compact";
        return "regular";
    };

    const renderYaku = (ownerLabel, yakuDetails = [], capturedCards = []) => (
        <div className="yaku-list" aria-label="Yakus">
            {yakuDetails.length > 0 ? (
                yakuDetails.map((yaku, index) => (
                    <YakuChip
                        key={`${yaku.name}-${yaku.points}-${index}`}
                        ownerLabel={ownerLabel}
                        yaku={yaku}
                        capturedCards={capturedCards}
                    />
                ))
            ) : (
                <span className="yaku-empty">Sem yaku</span>
            )}
        </div>
    );

    const renderSection = ({ ownerLabel, score, groups, tone, yakuDetails, capturedCards }) => (
        <section className={`captured-section ${tone}`}>
            <div className="captured-header">
                <span className="captured-owner">{ownerLabel}</span>
                <span className="captured-score">{score.toString().padStart(2, "0")} pts</span>
            </div>
            {renderYaku(ownerLabel, yakuDetails, capturedCards)}

            <div className="captured-grid">
                {categories.map((category) => {
                    const cards = groups[category.key] || [];
                    const densityClass = getDensityClass(cards.length);
                    return (
                        <ScoreCategoryRow
                            key={`${tone}-${category.key}`}
                            ownerLabel={ownerLabel}
                            categoryLabel={category.label}
                            cards={cards}
                            densityClass={densityClass}
                        />
                    );
                })}
            </div>
        </section>
    );

    const board = (
        <aside className="scoreboard" data-tour="scores">
            <div className="scoreboard-title">{!compact && <div className="scoreboard-guide"><GameGuide /></div>}Pontuação e Capturas</div>
            {renderSection({
                ownerLabel: opponentName,
                score: opponentScore,
                groups: cpuGroups,
                yakuDetails: opponentYaku,
                capturedCards: opponentCaptured,
                tone: "opponent",
            })}
            {renderSection({
                ownerLabel: playerName,
                score: playerScore,
                groups: playerGroups,
                yakuDetails: playerYaku,
                capturedCards: playerCaptured,
                tone: "player",
            })}
        </aside>
    );
    if (!compact) return board;
    return <>
        <div className="mobile-scorebar" data-tour="scores">
            <span title={playerName}>{playerName}: <strong>{playerScore} pts</strong></span>
            <span title={opponentName}>{opponentName}: <strong>{opponentScore} pts</strong></span>
            <GameGuide />
            <Button size="small" variant="contained" onClick={() => setOpen(true)} aria-haspopup="dialog">Pontuação e capturas</Button>
        </div>
        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" aria-labelledby="score-dialog-title" className="score-dialog">
            <DialogTitle id="score-dialog-title">Pontuação e capturas</DialogTitle>
            <DialogContent dividers>{board}</DialogContent>
            <DialogActions><Button onClick={() => setOpen(false)}>Voltar ao jogo</Button></DialogActions>
        </Dialog>
    </>;
}
