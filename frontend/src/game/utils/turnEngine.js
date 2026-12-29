import { BOGEYMAN_CARD_ID, cardValue, computeKoiKoiScore, getSpecialVictoryYaku } from "./scoring";

export function getActorLabel(index) {
    return index === 0 ? "PLAYER" : "CPU";
}

export function createMoveRecord(player, move, scoreAfterMove) {
    return {
        player,
        cardPlayed: move.cardPlayed ?? null,
        cardTaken: move.cardTaken ?? null,
        timestamp: new Date().toISOString(),
        scoreAfterMove,
    };
}

export function canMatchFromHand(handCard, tableCard) {
    if (!handCard || !tableCard) {
        return false;
    }

    if (handCard.month === tableCard.month) {
        return true;
    }

    // Da mão: o Bicho-Papão (nov-ko) pode capturar qualquer carta de valor > 0 na mesa.
    // Se o Bicho-Papão estiver na mesa, só pode ser capturado da mão por carta de Novembro.
    if (handCard.id === BOGEYMAN_CARD_ID && cardValue(tableCard) > 0) {
        return true;
    }

    return false;
}

export function canMatchFromDeck(deckCard, tableCard) {
    if (!deckCard || !tableCard) {
        return false;
    }

    if (deckCard.month === tableCard.month) {
        return true;
    }

    // Do monte: o Bicho-Papão pode capturar qualquer carta de valor > 0 na mesa
    // ou ser capturado por qualquer carta de valor > 0 puxada do monte.
    if (deckCard.id === BOGEYMAN_CARD_ID && cardValue(tableCard) > 0) {
        return true;
    }

    if (tableCard.id === BOGEYMAN_CARD_ID && cardValue(deckCard) > 0) {
        return true;
    }

    return false;
}

export function findMatchingCards(tableCards = [], card, source = "HAND") {
    if (!card) {
        return [];
    }

    const matcher = source === "DRAW" ? canMatchFromDeck : canMatchFromHand;
    return tableCards.filter((tableCard) => matcher(card, tableCard));
}

export function findBestMatchingCard(tableCards = [], card, source = "HAND") {
    const matches = findMatchingCards(tableCards, card, source);
    if (matches.length === 0) {
        return null;
    }

    return matches.reduce((best, candidate) => (
        cardValue(candidate) > cardValue(best) ? candidate : best
    ), matches[0]);
}

export function findMatchingCard(tableCards = [], card, source = "HAND") {
    return findBestMatchingCard(tableCards, card, source);
}

function markInvalidState(prevState, reason) {
    console.error(reason, {
        drawPileSize: prevState.drawPile?.length ?? 0,
        playerHandSize: prevState.players?.[0]?.hand?.length ?? 0,
        opponentHandSize: prevState.players?.[1]?.hand?.length ?? 0,
        currentTurn: prevState.currentTurn,
        turnPhase: prevState.turnPhase,
        turnIndex: prevState.turnIndex,
    });

    return {
        ...prevState,
        status: "INVALID_STATE",
        turnPhase: "INVALID_STATE",
        invalidReason: reason,
        pendingDrawnCard: null,
    };
}

function updateActor(prevState, actorIndex, updates) {
    const players = Array.isArray(prevState.players) ? prevState.players : [];
    return actorIndex === 0
        ? [{ ...players[0], ...updates }, players[1]]
        : [players[0], { ...players[1], ...updates }];
}

function finishBySpecialVictory(prevState, actorIndex, updatedActor, specialYaku) {
    return {
        ...prevState,
        players: updateActor(prevState, actorIndex, updatedActor),
        status: "FINISHED",
        turnPhase: `SPECIAL_VICTORY_${specialYaku.name.toUpperCase()}`,
        specialVictoryYaku: specialYaku.name,
        pendingDrawnCard: null,
        endTime: new Date().toISOString(),
    };
}

function resolveCaptureTarget(tableCards, card, selectedTableCardId, source = "HAND") {
    const matchingCards = findMatchingCards(tableCards, card, source);
    if (matchingCards.length === 0) {
        return { capturedTableCards: [], unresolvedMatches: [] };
    }

    if (matchingCards.length === 1) {
        return { capturedTableCards: [matchingCards[0]], unresolvedMatches: [] };
    }

    const selectedMatch = selectedTableCardId
        ? matchingCards.find((tableCard) => tableCard.id === selectedTableCardId)
        : null;

    if (selectedMatch) {
        return { capturedTableCards: [selectedMatch], unresolvedMatches: [] };
    }

    return { capturedTableCards: [], unresolvedMatches: matchingCards };
}

export function resolvePlayedCard(prevState, actorIndex, card, options = {}) {
    const actor = prevState.players?.[actorIndex];
    if (!actor || !card) {
        return prevState;
    }

    const source = options.source || "HAND";
    const selectedTableCardId = options.cardTaken ?? options.selectedTableCardId ?? null;
    const { capturedTableCards, unresolvedMatches } = resolveCaptureTarget(prevState.tableCards || [], card, selectedTableCardId, source);

    if (unresolvedMatches.length > 0 && options.deferMultipleChoice) {
        return {
            ...prevState,
            pendingDrawnCard: card,
            currentTurn: getActorLabel(actorIndex),
            turnPhase: "RESOLVE_DRAW",
        };
    }

    const shouldCapture = capturedTableCards.length > 0;
    const nextHand = source === "HAND"
        ? actor.hand.filter((handCard) => handCard.id !== card.id)
        : actor.hand;
    const nextTableCards = shouldCapture
        ? prevState.tableCards.filter((tableCard) => !capturedTableCards.some((captured) => captured.id === tableCard.id))
        : [...prevState.tableCards, card];
    const nextCapturedCards = shouldCapture
        ? [...actor.capturedCards, card, ...capturedTableCards]
        : actor.capturedCards;
    const nextScore = computeKoiKoiScore(nextCapturedCards).score;
    const updatedActor = {
        ...actor,
        hand: nextHand,
        capturedCards: nextCapturedCards,
        score: nextScore,
    };
    const nextMoves = [...(prevState.moves || []), createMoveRecord(getActorLabel(actorIndex), {
        cardPlayed: card.id,
        cardTaken: capturedTableCards.length === 1 ? capturedTableCards[0].id : null,
    }, nextScore)];
    const stateAfterMove = {
        ...prevState,
        tableCards: nextTableCards,
        moves: nextMoves,
    };
    const specialYaku = shouldCapture ? getSpecialVictoryYaku(nextCapturedCards) : null;

    if (specialYaku) {
        return finishBySpecialVictory(stateAfterMove, actorIndex, updatedActor, specialYaku);
    }

    return {
        ...stateAfterMove,
        players: updateActor(prevState, actorIndex, updatedActor),
    };
}

export function resolvePlayMove(prevState, actorIndex, move) {
    if (prevState.turnPhase !== "PLAY" || !move?.cardPlayed) {
        return prevState;
    }

    const actor = prevState.players?.[actorIndex];
    const playedCard = actor?.hand?.find((card) => card.id === move.cardPlayed);
    if (!actor || !playedCard) {
        return prevState;
    }

    const matchingCards = findMatchingCards(prevState.tableCards || [], playedCard, "HAND");
    if (matchingCards.length > 0) {
        if (!move.cardTaken || !matchingCards.some((tableCard) => tableCard.id === move.cardTaken)) {
            return prevState;
        }
    } else if (move.cardTaken) {
        return prevState;
    }

    const resolvedState = resolvePlayedCard(prevState, actorIndex, playedCard, {
        source: "HAND",
        cardTaken: move.cardTaken,
    });

    if (resolvedState.status === "FINISHED") {
        return resolvedState;
    }

    return {
        ...resolvedState,
        currentTurn: getActorLabel(actorIndex),
        turnPhase: "DRAW",
    };
}

function finishTurnAfterResolve(prevState, actorIndex) {
    if (prevState.status === "FINISHED") {
        return prevState;
    }

    if (!hasCardsInHands(prevState)) {
        return {
            ...prevState,
            status: "FINISHED",
            turnPhase: "NO_MORE_HAND_CARDS",
            pendingDrawnCard: null,
            endTime: new Date().toISOString(),
            turnIndex: (prevState.turnIndex || 0) + 1,
        };
    }

    return {
        ...prevState,
        pendingDrawnCard: null,
        currentTurn: getActorLabel(actorIndex === 0 ? 1 : 0),
        turnPhase: "PLAY",
        turnIndex: (prevState.turnIndex || 0) + 1,
    };
}

export function resolvePendingDrawCapture(prevState, actorIndex, tableCard) {
    const pendingDrawnCard = prevState.pendingDrawnCard;
    if (prevState.turnPhase !== "RESOLVE_DRAW" || !pendingDrawnCard || !tableCard || !canMatchFromDeck(pendingDrawnCard, tableCard)) {
        return prevState;
    }

    return finishTurnAfterResolve(
        resolvePlayedCard(prevState, actorIndex, pendingDrawnCard, {
            source: "DRAW",
            cardTaken: tableCard.id,
        }),
        actorIndex
    );
}

export function resolvePendingDrawToTable(prevState, actorIndex) {
    const pendingDrawnCard = prevState.pendingDrawnCard;
    if (prevState.turnPhase !== "RESOLVE_DRAW" || !pendingDrawnCard) {
        return prevState;
    }

    // Não é permitido descartar uma carta comprada que combina com a mesa.
    if (findMatchingCards(prevState.tableCards || [], pendingDrawnCard, "DRAW").length > 0) {
        return prevState;
    }

    return finishTurnAfterResolve(
        resolvePlayedCard(prevState, actorIndex, pendingDrawnCard, {
            source: "DRAW",
        }),
        actorIndex
    );
}

export function resolveDrawMove(prevState, actorIndex, options = {}) {
    if (prevState.turnPhase !== "DRAW" || prevState.pendingDrawnCard) {
        return prevState;
    }

    const actor = prevState.players?.[actorIndex];
    if (!actor) {
        return prevState;
    }

    const drawPile = Array.isArray(prevState.drawPile) ? prevState.drawPile : [];
    const [drawnCard, ...rest] = drawPile;
    if (!drawnCard) {
        const playerHandSize = prevState.players?.[0]?.hand?.length ?? 0;
        const opponentHandSize = prevState.players?.[1]?.hand?.length ?? 0;
        if (playerHandSize > 0 || opponentHandSize > 0) {
            return markInvalidState(prevState, "Invalid game state: deck is empty while players still have cards in hand.");
        }

        return finishTurnAfterResolve(prevState, actorIndex);
    }

    const stateWithDrawnCard = {
        ...prevState,
        drawPile: rest,
        pendingDrawnCard: drawnCard,
        currentTurn: getActorLabel(actorIndex),
    };

    const matchingCards = findMatchingCards(prevState.tableCards || [], drawnCard, "DRAW");
    const shouldDeferChoice = !options.autoResolve && matchingCards.length > 0;
    if (shouldDeferChoice) {
        return {
            ...stateWithDrawnCard,
            turnPhase: "RESOLVE_DRAW",
        };
    }

    const bestTarget = findBestMatchingCard(prevState.tableCards || [], drawnCard, "DRAW");
    const resolvedState = resolvePlayedCard(stateWithDrawnCard, actorIndex, drawnCard, {
        source: "DRAW",
        cardTaken: bestTarget?.id ?? null,
    });

    return finishTurnAfterResolve(resolvedState, actorIndex);
}

export function fallbackMove(state, actorIndex) {
    const actor = state.players?.[actorIndex];
    if (!actor?.hand?.length) {
        return null;
    }

    const playedCard = actor.hand[0];
    const matchingCard = findMatchingCard(state.tableCards || [], playedCard, "HAND");

    return {
        cardPlayed: playedCard.id,
        cardTaken: matchingCard?.id ?? null,
    };
}

export function hasCardsInHands(state) {
    return (state.players?.[0]?.hand?.length ?? 0) > 0 || (state.players?.[1]?.hand?.length ?? 0) > 0;
}
