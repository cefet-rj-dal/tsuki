import { createInitialDeal } from "./dealing";
import januaryKo from "../assets/cards/Hanafuda_January_Ko.svg";
import januaryTan from "../assets/cards/Hanafuda_January_Tan.svg";
import januaryKasu1 from "../assets/cards/Hanafuda_January_Kasu_1.svg";
import januaryKasu2 from "../assets/cards/Hanafuda_January_Kasu_2.svg";

import februaryTane from "../assets/cards/Hanafuda_February_Tane.svg";
import februaryTan from "../assets/cards/Hanafuda_February_Tan.svg";
import februaryKasu1 from "../assets/cards/Hanafuda_February_Kasu_1.svg";
import februaryKasu2 from "../assets/cards/Hanafuda_February_Kasu_2.svg";

import marchKo from "../assets/cards/Hanafuda_March_Ko.svg";
import marchTan from "../assets/cards/Hanafuda_March_Tan.svg";
import marchKasu1 from "../assets/cards/Hanafuda_March_Kasu_1.svg";
import marchKasu2 from "../assets/cards/Hanafuda_March_Kasu_2.svg";

import aprilTane from "../assets/cards/Hanafuda_April_Tane.svg";
import aprilTan from "../assets/cards/Hanafuda_April_Tan.svg";
import aprilKasu1 from "../assets/cards/Hanafuda_April_Kasu_1.svg";
import aprilKasu2 from "../assets/cards/Hanafuda_April_Kasu_2.svg";

import mayTane from "../assets/cards/Hanafuda_May_Tane.svg";
import mayTan from "../assets/cards/Hanafuda_May_Tan.svg";
import mayKasu1 from "../assets/cards/Hanafuda_May_Kasu_1.svg";
import mayKasu2 from "../assets/cards/Hanafuda_May_Kasu_2.svg";

import juneTane from "../assets/cards/Hanafuda_June_Tane.svg";
import juneTan from "../assets/cards/Hanafuda_June_Tan.svg";
import juneKasu1 from "../assets/cards/Hanafuda_June_Kasu_1.svg";
import juneKasu2 from "../assets/cards/Hanafuda_June_Kasu_2.svg";

import julyTane from "../assets/cards/Hanafuda_July_Tane.svg";
import julyTan from "../assets/cards/Hanafuda_July_Tan.svg";
import julyKasu1 from "../assets/cards/Hanafuda_July_Kasu_1.svg";
import julyKasu2 from "../assets/cards/Hanafuda_July_Kasu_2.svg";

import augustKo from "../assets/cards/Hanafuda_August_Ko.svg";
import augustTane from "../assets/cards/Hanafuda_August_Tane.svg";
import augustKasu1 from "../assets/cards/Hanafuda_August_Kasu_1.svg";
import augustKasu2 from "../assets/cards/Hanafuda_August_Kasu_2.svg";

import septemberTane from "../assets/cards/Hanafuda_September_Tane.svg";
import septemberTan from "../assets/cards/Hanafuda_September_Tan.svg";
import septemberKasu1 from "../assets/cards/Hanafuda_September_Kasu_1.svg";
import septemberKasu2 from "../assets/cards/Hanafuda_September_Kasu_2.svg";

import octoberTane from "../assets/cards/Hanafuda_October_Tane.svg";
import octoberTan from "../assets/cards/Hanafuda_October_Tan.svg";
import octoberKasu1 from "../assets/cards/Hanafuda_October_Kasu_1.svg";
import octoberKasu2 from "../assets/cards/Hanafuda_October_Kasu_2.svg";

import novemberKo from "../assets/cards/Hanafuda_November_Ko.svg";
import novemberTane from "../assets/cards/Hanafuda_November_Tane.svg";
import novemberTan from "../assets/cards/Hanafuda_November_Tan.svg";
import novemberKasu from "../assets/cards/Hanafuda_November_Kasu.svg";

import decemberKo from "../assets/cards/Hanafuda_December_Ko.svg";
import decemberTane from "../assets/cards/Hanafuda_December_Tane.svg";
import decemberKasu1 from "../assets/cards/Hanafuda_December_Kasu_1.svg";
import decemberKasu2 from "../assets/cards/Hanafuda_December_Kasu_2.svg";

const cards = [
    { id: "jan-ko", name: "January - Ko", month: 1, type: "hikari", tags: ["crane"], image: januaryKo },
    { id: "jan-tan", name: "January - Tan", month: 1, type: "tanzaku", tags: ["red_poetry"], image: januaryTan },
    { id: "jan-kasu-1", name: "January - Kasu 1", month: 1, type: "kasu", tags: [], image: januaryKasu1 },
    { id: "jan-kasu-2", name: "January - Kasu 2", month: 1, type: "kasu", tags: [], image: januaryKasu2 },

    { id: "feb-tane", name: "February - Tane", month: 2, type: "tane", tags: ["bird"], image: februaryTane },
    { id: "feb-tan", name: "February - Tan", month: 2, type: "tanzaku", tags: ["red_poetry"], image: februaryTan },
    { id: "feb-kasu-1", name: "February - Kasu 1", month: 2, type: "kasu", tags: [], image: februaryKasu1 },
    { id: "feb-kasu-2", name: "February - Kasu 2", month: 2, type: "kasu", tags: [], image: februaryKasu2 },

    { id: "mar-ko", name: "March - Ko", month: 3, type: "hikari", tags: ["curtain"], image: marchKo },
    { id: "mar-tan", name: "March - Tan", month: 3, type: "tanzaku", tags: ["red_poetry"], image: marchTan },
    { id: "mar-kasu-1", name: "March - Kasu 1", month: 3, type: "kasu", tags: [], image: marchKasu1 },
    { id: "mar-kasu-2", name: "March - Kasu 2", month: 3, type: "kasu", tags: [], image: marchKasu2 },

    { id: "apr-tane", name: "April - Tane", month: 4, type: "tane", tags: ["cuckoo"], image: aprilTane },
    { id: "apr-tan", name: "April - Tan", month: 4, type: "tanzaku", tags: [], image: aprilTan },
    { id: "apr-kasu-1", name: "April - Kasu 1", month: 4, type: "kasu", tags: [], image: aprilKasu1 },
    { id: "apr-kasu-2", name: "April - Kasu 2", month: 4, type: "kasu", tags: [], image: aprilKasu2 },

    { id: "may-tane", name: "May - Tane", month: 5, type: "tane", tags: ["bridge"], image: mayTane },
    { id: "may-tan", name: "May - Tan", month: 5, type: "tanzaku", tags: [], image: mayTan },
    { id: "may-kasu-1", name: "May - Kasu 1", month: 5, type: "kasu", tags: [], image: mayKasu1 },
    { id: "may-kasu-2", name: "May - Kasu 2", month: 5, type: "kasu", tags: [], image: mayKasu2 },

    { id: "jun-tane", name: "June - Tane", month: 6, type: "tane", tags: ["butterfly"], image: juneTane },
    { id: "jun-tan", name: "June - Tan", month: 6, type: "tanzaku", tags: ["blue_tanzaku"], image: juneTan },
    { id: "jun-kasu-1", name: "June - Kasu 1", month: 6, type: "kasu", tags: [], image: juneKasu1 },
    { id: "jun-kasu-2", name: "June - Kasu 2", month: 6, type: "kasu", tags: [], image: juneKasu2 },

    { id: "jul-tane", name: "July - Tane", month: 7, type: "tane", tags: ["boar"], image: julyTane },
    { id: "jul-tan", name: "July - Tan", month: 7, type: "tanzaku", tags: [], image: julyTan },
    { id: "jul-kasu-1", name: "July - Kasu 1", month: 7, type: "kasu", tags: [], image: julyKasu1 },
    { id: "jul-kasu-2", name: "July - Kasu 2", month: 7, type: "kasu", tags: [], image: julyKasu2 },

    { id: "aug-ko", name: "August - Ko", month: 8, type: "hikari", tags: ["moon"], image: augustKo },
    { id: "aug-tane", name: "August - Tane", month: 8, type: "tane", tags: ["geese"], image: augustTane },
    { id: "aug-kasu-1", name: "August - Kasu 1", month: 8, type: "kasu", tags: [], image: augustKasu1 },
    { id: "aug-kasu-2", name: "August - Kasu 2", month: 8, type: "kasu", tags: [], image: augustKasu2 },

    { id: "sep-tane", name: "September - Tane", month: 9, type: "tane", tags: ["sake_cup"], image: septemberTane },
    { id: "sep-tan", name: "September - Tan", month: 9, type: "tanzaku", tags: ["blue_tanzaku"], image: septemberTan },
    { id: "sep-kasu-1", name: "September - Kasu 1", month: 9, type: "kasu", tags: [], image: septemberKasu1 },
    { id: "sep-kasu-2", name: "September - Kasu 2", month: 9, type: "kasu", tags: [], image: septemberKasu2 },

    { id: "oct-tane", name: "October - Tane", month: 10, type: "tane", tags: ["deer"], image: octoberTane },
    { id: "oct-tan", name: "October - Tan", month: 10, type: "tanzaku", tags: ["blue_tanzaku"], image: octoberTan },
    { id: "oct-kasu-1", name: "October - Kasu 1", month: 10, type: "kasu", tags: [], image: octoberKasu1 },
    { id: "oct-kasu-2", name: "October - Kasu 2", month: 10, type: "kasu", tags: [], image: octoberKasu2 },

    { id: "nov-ko", name: "November - Ko", month: 11, type: "hikari", tags: ["rain"], image: novemberKo },
    { id: "nov-tane", name: "November - Tane", month: 11, type: "tane", tags: ["swallow"], image: novemberTane },
    { id: "nov-tan", name: "November - Tan", month: 11, type: "tanzaku", tags: [], image: novemberTan },
    { id: "nov-kasu", name: "November - Kasu", month: 11, type: "kasu", tags: [], image: novemberKasu },

    { id: "dec-ko", name: "December - Ko", month: 12, type: "hikari", tags: ["phoenix"], image: decemberKo },
    { id: "dec-tane", name: "December - Tane", month: 12, type: "tane", tags: [], image: decemberTane },
    { id: "dec-kasu-1", name: "December - Kasu 1", month: 12, type: "kasu", tags: [], image: decemberKasu1 },
    { id: "dec-kasu-2", name: "December - Kasu 2", month: 12, type: "kasu", tags: [], image: decemberKasu2 },
];

export const cardCatalog = cards;
const cardById = new Map(cards.map((card) => [card.id, card]));

export function getCardById(cardId) {
    const card = cardById.get(cardId);
    if (!card) {
        return null;
    }

    return {
        ...card,
        tags: Array.isArray(card.tags) ? [...card.tags] : [],
    };
}

function hydrateCards(cardIds = []) {
    return cardIds.map((cardId) => getCardById(cardId)).filter(Boolean);
}

function normalizeList(value) {
    return Array.isArray(value) ? value.filter(Boolean) : [];
}

function normalizeTurn(value) {
    if (!value) {
        return "PLAYER";
    }

    if (value === "USER" || value === "PLAYER") {
        return "PLAYER";
    }

    if (value === "OPPONENT" || value === "CPU") {
        return "CPU";
    }

    return String(value).trim().toUpperCase();
}

function normalizeMove(move) {
    if (!move || typeof move !== "object") {
        return null;
    }

    return {
        player: move.player ?? null,
        cardPlayed: move.cardPlayed ?? null,
        cardTaken: move.cardTaken ?? null,
        timestamp: move.timestamp ?? null,
        scoreAfterMove: Number.isFinite(move.scoreAfterMove) ? move.scoreAfterMove : 0,
    };
}

function normalizeCardId(value) {
    return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function buildGameStateFromSnapshot(snapshot = {}) {
    const playerHand = hydrateCards(normalizeList(snapshot.userHand ?? snapshot.playerHand));
    const opponentHand = hydrateCards(normalizeList(snapshot.opponentHand ?? snapshot.cpuHand));
    const tableCards = hydrateCards(normalizeList(snapshot.tableCards));
    const drawPile = hydrateCards(normalizeList(snapshot.drawPile));
    const playerCapturedCards = hydrateCards(normalizeList(snapshot.userCapturedCards ?? snapshot.playerCapturedCards));
    const opponentCapturedCards = hydrateCards(normalizeList(snapshot.opponentCapturedCards ?? snapshot.cpuCapturedCards));
    const moves = normalizeList(snapshot.moves).map(normalizeMove).filter(Boolean);
    const pendingDrawnCard = getCardById(normalizeCardId(snapshot.pendingDrawnCard));

    return {
        players: [
            {
                id: "player",
                name: "Voce",
                hand: playerHand,
                capturedCards: playerCapturedCards,
                score: Number.isFinite(snapshot.userScore) ? snapshot.userScore : 0,
            },
            {
                id: "cpu",
                name: snapshot.opponentName || "CPU",
                hand: opponentHand,
                capturedCards: opponentCapturedCards,
                score: Number.isFinite(snapshot.opponentScore) ? snapshot.opponentScore : 0,
            },
        ],
        tableCards,
        drawPile,
        pendingDrawnCard,
        moves,
        currentTurn: normalizeTurn(snapshot.currentTurn),
        turnPhase: snapshot.turnPhase || "PLAY",
        gameMode: snapshot.gameMode || "ADVANCED",
        captureRequired: Boolean(snapshot.captureRequired),
        turnIndex: Number.isFinite(snapshot.turnIndex) ? snapshot.turnIndex : 0,
        status: snapshot.status || "IN_PROGRESS",
        endTime: snapshot.endTime ?? null,
        specialVictoryYaku: snapshot.specialVictoryYaku ?? null,
    };
}

export function buildGameStateSnapshot(gameState = {}, extra = {}) {
    const players = Array.isArray(gameState.players) ? gameState.players : [];
    const player = players[0] || { hand: [], capturedCards: [], score: 0 };
    const opponent = players[1] || { hand: [], capturedCards: [], score: 0 };
    const moves = Array.isArray(gameState.moves) ? gameState.moves : [];

    return {
        userHand: normalizeList(player.hand).map((card) => card.id),
        opponentHand: normalizeList(opponent.hand).map((card) => card.id),
        tableCards: normalizeList(gameState.tableCards).map((card) => card.id),
        drawPile: normalizeList(gameState.drawPile).map((card) => card.id),
        userCapturedCards: normalizeList(player.capturedCards).map((card) => card.id),
        opponentCapturedCards: normalizeList(opponent.capturedCards).map((card) => card.id),
        pendingDrawnCard: gameState.pendingDrawnCard?.id ?? extra.pendingDrawnCard ?? null,
        moves: moves.map(normalizeMove).filter(Boolean),
        currentTurn: normalizeTurn(gameState.currentTurn),
        turnPhase: gameState.turnPhase || "PLAY",
        gameMode: gameState.gameMode || "ADVANCED",
        captureRequired: Boolean(gameState.captureRequired),
        turnIndex: Number.isFinite(gameState.turnIndex) ? gameState.turnIndex : 0,
        userScore: Number.isFinite(player.score) ? player.score : 0,
        opponentScore: Number.isFinite(opponent.score) ? opponent.score : 0,
        status: gameState.status || "IN_PROGRESS",
        startTime: gameState.startTime ?? extra.startTime ?? null,
        endTime: gameState.endTime ?? extra.endTime ?? null,
        specialVictoryYaku: gameState.specialVictoryYaku ?? extra.specialVictoryYaku ?? null,
    };
}

let lastOya = null;

export function determineOya(random = Math.random) {
    if (lastOya === null) {
        lastOya = random() < 0.5 ? "PLAYER" : "CPU";
    } else {
        lastOya = lastOya === "PLAYER" ? "CPU" : "PLAYER";
    }
    return lastOya;
}

export function resetOya() {
    lastOya = null;
}

export function initializeGame(options = {}) {
    const { playerHand, opponentHand, tableCards, drawPile } = createInitialDeal(
        cards.map(card => getCardById(card.id)), options
    );
    const startingTurn = options.startingTurn || determineOya(options.random);

    return {
        players: [
            { id: "player", name: "Voce", hand: playerHand, capturedCards: [], score: 0 },
            { id: "cpu", name: "CPU", hand: opponentHand, capturedCards: [], score: 0 },
        ],
        tableCards,
        drawPile,
        pendingDrawnCard: null,
        moves: [],
        currentTurn: startingTurn,
        turnPhase: "PLAY",
        gameMode: "ADVANCED",
        captureRequired: false,
        turnIndex: 0,
        status: "IN_PROGRESS",
    };
}
