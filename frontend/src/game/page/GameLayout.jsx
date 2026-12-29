import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMediaQuery } from "@mui/material";
import Card from "../components/card/Card";
import Table from "../components/table/Table";
import Hand from "../components/hand/Hand";
import DrawPile from "../components/draw-pile/DrawPile";
import ScoreBoard from "../components/score-board/ScoreBoard";
import {
    buildGameStateFromSnapshot,
    buildGameStateSnapshot,
    getCardById,
    initializeGame,
} from "../utils/gameData";
import { computeKoiKoiScore, getSpecialVictoryYaku } from "../utils/scoring";
import {
    fallbackMove,
    getActorLabel,
    hasCardsInHands,
    resolveDrawMove,
    resolvePendingDrawCapture,
    resolvePendingDrawToTable,
    resolvePlayMove,
} from "../utils/turnEngine";
import { decideAiMove, finishMatch } from "../api/matchApi";
import { useGameStore } from "../../zustand/game/game";
import { useTutorial } from "../../components/tutorial/TutorialProvider";
import "./GameLayout.css";

function serializeCard(card) {
    return {
        id: card.id,
        name: card.name,
        month: card.month,
        type: card.type,
        tags: Array.isArray(card.tags) ? card.tags : [],
    };
}

function formatTraceCard(cardId) {
    if (!cardId) {
        return "sem captura";
    }

    const card = getCardById(cardId);
    return card?.name || cardId;
}

function formatTraceValue(value) {
    if (value == null || Number.isNaN(Number(value))) {
        return null;
    }

    return Number(value).toFixed(1).replace(".0", "");
}

function formatCardLabel(cardId) {
    if (!cardId) {
        return "sem carta";
    }

    const card = getCardById(cardId);
    return card?.name || cardId;
}

function buildTurnGuide({ observerMode, currentTurn, turnPhase, pendingDrawnCard, pendingMatches, selectedCard, matchingCards, captureRequired }) {
    const isPlayerTurn = currentTurn === "PLAYER";
    const actorLabel = observerMode
        ? (isPlayerTurn ? "IA 1" : "IA 2")
        : (isPlayerTurn ? "Sua vez" : "Vez da IA");

    if (turnPhase === "AI_REVIEW") {
        return {
            kicker: "Pausa tática",
            title: observerMode ? "IA 1 terminou a jogada" : "A IA terminou a jogada",
            detail: observerMode
                ? "Revise o tabuleiro e o raciocínio antes da proxima IA agir."
                : "Revise o tabuleiro e a jogada executada antes de continuar.",
        };
    }

    if (!isPlayerTurn) {
        return {
            kicker: actorLabel,
            title: observerMode ? "IA em ação" : "IA pensando",
            detail: observerMode
                ? "A sequência vai mostrar compra, resolução e captura quando houver."
                : "Aguarde a compra e a resolução da jogada.",
        };
    }

    if (turnPhase === "PLAY") {
        if (selectedCard) {
            return {
                kicker: actorLabel,
                title: matchingCards.length ? "Toque em uma carta destacada" : "Envie a carta para a mesa",
                detail: matchingCards.length
                    ? "Toque na carta correspondente da mesa para capturar."
                    : "Toque no espaço livre da mesa ou use Descartar na mesa.",
            };
        }
        return {
            kicker: actorLabel,
            title: "Escolha uma carta da mão",
            detail: captureRequired && selectedCard
                ? "Essa carta exige captura se houver correspondencia na mesa."
                : "Clique, arraste ou toque em uma carta para iniciar a jogada.",
        };
    }

    if (turnPhase === "DRAW") {
        return {
            kicker: actorLabel,
            title: "Hora de comprar",
            detail: "Clique no monte para comprar a carta do turno.",
        };
    }

    if (turnPhase === "RESOLVE_DRAW") {
        return {
            kicker: actorLabel,
            title: pendingMatches.length > 0 ? "Combine com a mesa" : "Envie a carta para a mesa",
            detail: pendingMatches.length > 0
                ? "A carta comprada encontrou correspondencia. Selecione a carta da mesa para capturar."
                : pendingDrawnCard
                    ? `A carta ${pendingDrawnCard.name || "comprada"} não combina com a mesa. Envie-a para o centro.`
                    : "Escolha como resolver a carta comprada.",
        };
    }

    return {
        kicker: actorLabel,
        title: "Pronto para jogar",
        detail: "Selecione uma carta para seguir com a partida.",
    };
}

function shouldAiCaptureDrawnCard(drawnCard, tableCards) {
    if (!drawnCard) {
        return false;
    }

    const typeScore = {
        hikari: 5,
        tane: 3,
        tanzaku: 2,
        kasu: 1,
    }[String(drawnCard.type || "").toLowerCase()] || 0;

    const tagBonus = Array.isArray(drawnCard.tags)
        ? drawnCard.tags.reduce((total, tag) => {
            if (tag === "rain" || tag === "blue_tanzaku") return total + 3;
            if (tag === "red_poetry") return total + 2;
            if (tag === "moon" || tag === "sake_cup" || tag === "curtain") return total + 2;
            return total;
        }, 0)
        : 0;

    const matchCount = Array.isArray(tableCards) ? tableCards.filter((tableCard) => tableCard?.month === drawnCard.month).length : 0;
    return (typeScore + tagBonus + matchCount) >= 5;
}

function withComputedScores(state) {
    const players = Array.isArray(state?.players) ? state.players : [];
    const player = players[0] || { capturedCards: [] };
    const opponent = players[1] || { capturedCards: [] };

    return {
        ...state,
        players: [
            {
                ...player,
                score: computeKoiKoiScore(player.capturedCards).score,
            },
            {
                ...opponent,
                score: computeKoiKoiScore(opponent.capturedCards).score,
            },
        ],
    };
}

function getGameOverSummary(playerScore, opponentScore, playerName, opponentName, turnPhase, specialVictoryYaku) {
    const isDrawPileEnd = turnPhase === "NO_DRAW_CARDS";
    const isHandEnd = turnPhase === "NO_MORE_HAND_CARDS";
    const isInvalidState = turnPhase === "INVALID_STATE";
    const isSpecialVictory = Boolean(specialVictoryYaku) || String(turnPhase || "").startsWith("SPECIAL_VICTORY_");
    const reason = isDrawPileEnd
        ? "O monte de compra acabou."
        : isHandEnd
            ? "As duas maos ficaram vazias. Cartas restantes do monte foram ignoradas."
            : isInvalidState
                ? "Estado invalido detectado no fluxo de turnos."
                : isSpecialVictory
                    ? `${specialVictoryYaku || "Yaku obrigatorio"} encerrou a partida automaticamente.`
                    : "A partida foi finalizada.";

    if (playerScore > opponentScore) {
        return {
            title: "Fim de jogo",
            result: `${playerName} venceu`,
            reason,
        };
    }

    if (opponentScore > playerScore) {
        return {
            title: "Fim de jogo",
            result: `${opponentName} venceu`,
            reason,
        };
    }

    return {
        title: "Fim de jogo",
        result: "Empate",
        reason,
    };
}

export default function GameLayout({
    playerAvatar,
    opponentAvatar,
    researchMode = false,
    observerMode = false,
    matchId,
    matchSnapshot,
    onReturnHome,
    onRematch,
}) {
    const canDragCards = useMediaQuery("(hover: hover) and (pointer: fine)");
    const { currentStep: tutorialStep } = useTutorial();
    const tutorialOpen = Boolean(tutorialStep);
    const tutorialOpenRef = useRef(tutorialOpen);
    tutorialOpenRef.current = tutorialOpen;
    const syncMatchState = useGameStore((state) => state.syncMatchState);
    const hydratedMatchIdRef = useRef(null);
    const latestGameStateRef = useRef(null);
    const aiTurnRequestRef = useRef(0);
    const aiRunningRef = useRef(false);
    const mountedRef = useRef(false);
    const [gameState, setGameState] = useState(() => {
        const initialState = matchSnapshot ? buildGameStateFromSnapshot(matchSnapshot) : initializeGame({
            balancedDeals: Boolean(researchMode && (observerMode ? playerAvatar : opponentAvatar)?.balancedDeals),
        });
        return observerMode ? { ...initialState, gameMode: "AI_VS_AI" } : initialState;
    });
    const [selectedCard, setSelectedCard] = useState(null);
    const [matchingCards, setMatchingCards] = useState([]);
    const [aiBusy, setAiBusy] = useState(false);
    const [draggingCardId, setDraggingCardId] = useState(null);
    const [aiMovePreview, setAiMovePreview] = useState(null);
    const [aiResearchTrace, setAiResearchTrace] = useState(null);
    const [turnGuideHidden, setTurnGuideHidden] = useState(false);
    const [researchPanelPosition, setResearchPanelPosition] = useState(null);
    const [researchPanelDragging, setResearchPanelDragging] = useState(false);
    const researchPanelPointerRef = useRef(null);

    const playerAiAlgorithmType = playerAvatar?.algorithmType || "RANDOM_PLAYER";
    const aiAlgorithmType = matchSnapshot?.algorithmType || opponentAvatar?.algorithmType || "RANDOM_PLAYER";
    const playerLabel = observerMode ? playerAvatar?.name || "IA 1" : playerAvatar?.name || "Voce";
    const opponentLabel = observerMode ? opponentAvatar?.name || "IA 2" : matchSnapshot?.opponentName || opponentAvatar?.name || "CPU";
    const captureRequired = Boolean(gameState.captureRequired);
    const gameStatus = gameState.status || "IN_PROGRESS";
    const currentTurn = gameState.currentTurn || "PLAYER";
    const turnPhase = gameState.turnPhase || "PLAY";
    const pendingDrawnCard = gameState.pendingDrawnCard || null;
    const pendingMatches = useMemo(
        () => (pendingDrawnCard
            ? gameState.tableCards.filter((tableCard) => tableCard.month === pendingDrawnCard.month)
            : []),
        [gameState.tableCards, pendingDrawnCard]
    );
    const aiPreviewCard = aiMovePreview?.cardId ? getCardById(aiMovePreview.cardId) : null;
    const isAiReviewPhase = turnPhase === "AI_REVIEW";
    const aiReviewNextTurn = gameState.reviewNextTurn || null;
    const turnGuide = useMemo(
        () => buildTurnGuide({
            observerMode,
            currentTurn,
            turnPhase,
            pendingDrawnCard,
            pendingMatches,
            selectedCard,
            matchingCards,
            captureRequired,
        }),
        [captureRequired, currentTurn, matchingCards, observerMode, pendingDrawnCard, pendingMatches, selectedCard, turnPhase]
    );
    const researchPanelStyle = useMemo(() => {
        if (!researchPanelPosition) {
            return undefined;
        }

        return {
            left: `${researchPanelPosition.x}px`,
            top: `${researchPanelPosition.y}px`,
            right: "auto",
            bottom: "auto",
        };
    }, [researchPanelPosition]);

    useEffect(() => {
        try {
            setTurnGuideHidden(localStorage.getItem("hanafuda_turn_guide_hidden") === "1");
        } catch {
            setTurnGuideHidden(false);
        }
    }, []);

    useEffect(() => {
        try {
            const saved = localStorage.getItem("hanafuda_research_panel_position");
            if (saved) {
                setResearchPanelPosition(JSON.parse(saved));
            }
        } catch {
            setResearchPanelPosition(null);
        }
    }, []);

    const hideTurnGuide = useCallback(() => {
        setTurnGuideHidden(true);
        try {
            localStorage.setItem("hanafuda_turn_guide_hidden", "1");
        } catch {
            // Ignore storage failures and keep the UI working.
        }
    }, []);

    const showTurnGuide = useCallback(() => {
        setTurnGuideHidden(false);
        try {
            localStorage.removeItem("hanafuda_turn_guide_hidden");
        } catch {
            // Ignore storage failures and keep the UI working.
        }
    }, []);

    const clampResearchPanelPosition = useCallback((nextPosition) => {
        if (typeof window === "undefined" || !nextPosition) {
            return nextPosition;
        }

        const panelWidth = 330;
        const panelHeight = 380;
        const padding = 8;
        const maxX = Math.max(padding, window.innerWidth - panelWidth - padding);
        const maxY = Math.max(padding, window.innerHeight - panelHeight - padding);

        return {
            x: Math.min(Math.max(padding, nextPosition.x), maxX),
            y: Math.min(Math.max(padding, nextPosition.y), maxY),
        };
    }, []);

    const handleResearchPanelPointerDown = useCallback((event) => {
        if (typeof window === "undefined") {
            return;
        }

        event.preventDefault();
        const current = researchPanelPosition || {
            x: window.innerWidth - 348,
            y: 92,
        };
        const pointerState = {
            pointerId: event.pointerId,
            offsetX: event.clientX - current.x,
            offsetY: event.clientY - current.y,
        };
        researchPanelPointerRef.current = pointerState;
        setResearchPanelDragging(true);
        event.currentTarget.setPointerCapture?.(event.pointerId);
    }, [researchPanelPosition]);

    const handleResearchPanelPointerMove = useCallback((event) => {
        const pointerState = researchPanelPointerRef.current;
        if (!pointerState || pointerState.pointerId !== event.pointerId) {
            return;
        }

        setResearchPanelPosition((current) => clampResearchPanelPosition({
            x: event.clientX - pointerState.offsetX,
            y: event.clientY - pointerState.offsetY,
        }) || current);
    }, [clampResearchPanelPosition]);

    const stopResearchPanelDrag = useCallback((event) => {
        const pointerState = researchPanelPointerRef.current;
        if (pointerState && pointerState.pointerId === event.pointerId) {
            researchPanelPointerRef.current = null;
            setResearchPanelDragging(false);
            setResearchPanelPosition((current) => {
                if (!current) {
                    return current;
                }

                const next = clampResearchPanelPosition(current);
                try {
                    localStorage.setItem("hanafuda_research_panel_position", JSON.stringify(next));
                } catch {
                    // Ignore storage failures and keep the UI working.
                }
                return next;
            });
        }
    }, [clampResearchPanelPosition]);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            aiTurnRequestRef.current += 1;
            aiRunningRef.current = false;
        };
    }, []);

    useEffect(() => {
        latestGameStateRef.current = gameState;
    }, [gameState]);

    useEffect(() => {
        if (!matchSnapshot || hydratedMatchIdRef.current === matchId) {
            return;
        }

        const hydratedState = buildGameStateFromSnapshot(matchSnapshot);
        const nextHydratedState = observerMode ? { ...hydratedState, gameMode: "AI_VS_AI" } : hydratedState;
        setGameState(nextHydratedState);
        latestGameStateRef.current = nextHydratedState;
        setSelectedCard(null);
        setMatchingCards([]);
        setAiMovePreview(null);
        setAiResearchTrace(null);
        setDraggingCardId(null);
        hydratedMatchIdRef.current = matchId ?? "__local__";
    }, [matchId, matchSnapshot, observerMode]);

    const persistState = useCallback(
        async (nextState, options = {}) => {
            // Once final, late AI animations or repeated clicks cannot reopen this match.
            if (latestGameStateRef.current?.status === "FINISHED") {
                return latestGameStateRef.current;
            }
            const shouldSync = options.sync !== false;
            const stateToPersist = withComputedScores(nextState);
            setGameState(stateToPersist);
            latestGameStateRef.current = stateToPersist;

            if (!matchId || !shouldSync) {
                return stateToPersist;
            }

            const savedState = await syncMatchState(
                matchId,
                buildGameStateSnapshot(stateToPersist, {
                    startTime: matchSnapshot?.startTime,
                    endTime: matchSnapshot?.endTime,
                })
            );

            if (stateToPersist.status === "FINISHED") {
                await finishMatch(matchId).then((finishedMatch) => {
                    if (finishedMatch) {
                        setGameState((current) => ({
                            ...current,
                            status: "FINISHED",
                            endTime: finishedMatch.endTime ?? current.endTime,
                        }));
                    }
                });
            }

            return savedState ?? stateToPersist;
        },
        [matchId, matchSnapshot, syncMatchState]
    );

    const finishCurrentMatch = useCallback(
        async (reason = "NO_DRAW_CARDS") => {
            const sourceState = latestGameStateRef.current;
            if (!sourceState || sourceState.status === "FINISHED") {
                return;
            }

            const finishedState = withComputedScores({
                ...sourceState,
                status: "FINISHED",
                endTime: new Date().toISOString(),
                turnPhase: reason,
                pendingDrawnCard: null,
            });

            await persistState(finishedState);
        },
        [persistState]
    );

    useEffect(() => {
        if (gameStatus !== "IN_PROGRESS" || pendingDrawnCard || gameState.drawPile.length > 0 || !hasCardsInHands(gameState)) {
            return;
        }

        console.error("Invalid game state: deck is empty while players still have cards in hand.", gameState);
        void finishCurrentMatch("INVALID_STATE");
    }, [finishCurrentMatch, gameState, gameState.drawPile.length, gameStatus, pendingDrawnCard]);

    useEffect(() => {
        const playerHandSize = gameState.players?.[0]?.hand?.length ?? 0;
        const opponentHandSize = gameState.players?.[1]?.hand?.length ?? 0;
        if (gameStatus !== "IN_PROGRESS" || turnPhase !== "PLAY" || pendingDrawnCard || playerHandSize > 0 || opponentHandSize > 0) {
            return;
        }

        void finishCurrentMatch("NO_MORE_HAND_CARDS");
    }, [finishCurrentMatch, gameState.players, gameStatus, pendingDrawnCard, turnPhase]);

    const handleCardSelect = useCallback(
        (card) => {
            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || turnPhase !== "PLAY" || aiBusy) {
                return;
            }

            if (selectedCard?.id === card.id) {
                setSelectedCard(null);
                setMatchingCards([]);
                return;
            }

            setSelectedCard(card);
            setMatchingCards(
                gameState.tableCards
                    .filter((tableCard) => tableCard.month === card.month)
                    .map((tableCard) => tableCard.id)
            );
        },
        [aiBusy, currentTurn, gameState.tableCards, gameStatus, observerMode, selectedCard, turnPhase]
    );

    const handleCardDragStart = useCallback(
        (card, event) => {
            const isPendingDrawCard = pendingDrawnCard && pendingDrawnCard.id === card.id;
            const allowedPhase = turnPhase === "PLAY" || (turnPhase === "RESOLVE_DRAW" && isPendingDrawCard);

            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || !allowedPhase || aiBusy) {
                event?.preventDefault?.();
                return;
            }

            if (turnPhase === "PLAY") {
                setSelectedCard(card);
                setMatchingCards(
                    gameState.tableCards
                        .filter((tableCard) => tableCard.month === card.month)
                        .map((tableCard) => tableCard.id)
                );
            } else {
                setSelectedCard(null);
                setMatchingCards([]);
            }

            setDraggingCardId(card.id);

            if (event?.dataTransfer) {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", card.id);
            }
        },
        [aiBusy, currentTurn, gameState.tableCards, gameStatus, observerMode, pendingDrawnCard, turnPhase]
    );

    const clearDragState = useCallback(() => {
        setDraggingCardId(null);
    }, []);

    const canDropSelectedCard = useCallback(() => {
        if (!selectedCard) {
            return false;
        }

        return true;
    }, [selectedCard]);

    const handleTableDragOver = useCallback(
        (event) => {
            const isPendingResolve = turnPhase === "RESOLVE_DRAW" && Boolean(pendingDrawnCard);

            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy) {
                return;
            }

            if (isPendingResolve) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                return;
            }

            if (turnPhase !== "PLAY" || !selectedCard || !canDropSelectedCard()) {
                return;
            }

            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
        },
        [aiBusy, canDropSelectedCard, currentTurn, gameStatus, observerMode, pendingDrawnCard, selectedCard, turnPhase]
    );

    const handleTableDrop = useCallback(
        (event) => {
            event.preventDefault();

            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy) {
                clearDragState();
                return;
            }

            if (turnPhase === "RESOLVE_DRAW") {
                if (!pendingDrawnCard) {
                    clearDragState();
                    return;
                }

                const nextState = resolvePendingDrawToTable(gameState, 0);
                clearDragState();
                persistState(nextState);
                return;
            }

            if (turnPhase !== "PLAY") {
                clearDragState();
                return;
            }

            if (!selectedCard || !canDropSelectedCard()) {
                clearDragState();
                return;
            }

            const nextState = resolvePlayMove(gameState, 0, {
                cardPlayed: selectedCard.id,
                cardTaken: null,
            });

            setSelectedCard(null);
            setMatchingCards([]);
            clearDragState();
            persistState(nextState);
        },
        [aiBusy, canDropSelectedCard, clearDragState, currentTurn, gameState, gameStatus, observerMode, pendingDrawnCard, persistState, selectedCard, turnPhase]
    );

    const handleTableCardDragOver = useCallback(
        (event) => {
            const isPendingResolve = turnPhase === "RESOLVE_DRAW" && Boolean(pendingDrawnCard);

            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy) {
                return;
            }

            if (isPendingResolve) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                return;
            }

            if (turnPhase !== "PLAY" || !selectedCard) {
                return;
            }

            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
        },
        [aiBusy, currentTurn, gameStatus, observerMode, pendingDrawnCard, selectedCard, turnPhase]
    );

    const handleTableCardDrop = useCallback(
        (tableCard, event) => {
            event.preventDefault();
            event.stopPropagation();

            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy) {
                clearDragState();
                return;
            }

            if (turnPhase === "RESOLVE_DRAW") {
                if (!pendingDrawnCard || tableCard.month !== pendingDrawnCard.month) {
                    clearDragState();
                    return;
                }

                const nextState = resolvePendingDrawCapture(gameState, 0, tableCard);
                clearDragState();
                persistState(nextState);
                return;
            }

            if (turnPhase !== "PLAY" || !selectedCard || tableCard.month !== selectedCard.month) {
                clearDragState();
                return;
            }

            const nextState = resolvePlayMove(gameState, 0, {
                cardPlayed: selectedCard.id,
                cardTaken: tableCard.id,
            });

            setSelectedCard(null);
            setMatchingCards([]);
            clearDragState();
            persistState(nextState);
        },
        [aiBusy, clearDragState, currentTurn, gameState, gameStatus, observerMode, pendingDrawnCard, persistState, selectedCard, turnPhase]
    );

    const handleTableCardClick = useCallback(
        (tableCard) => {
            if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy) {
                return;
            }

            if (turnPhase === "RESOLVE_DRAW") {
                if (!pendingDrawnCard || tableCard.month !== pendingDrawnCard.month) {
                    return;
                }

                const nextState = resolvePendingDrawCapture(gameState, 0, tableCard);
                clearDragState();
                persistState(nextState);
                return;
            }

            if (turnPhase !== "PLAY" || !selectedCard || tableCard.month !== selectedCard.month) {
                return;
            }

            const nextState = resolvePlayMove(gameState, 0, {
                cardPlayed: selectedCard.id,
                cardTaken: tableCard.id,
            });

            setSelectedCard(null);
            setMatchingCards([]);
            persistState(nextState);
        },
        [aiBusy, clearDragState, currentTurn, gameState, gameStatus, observerMode, pendingDrawnCard, persistState, selectedCard, turnPhase]
    );

    const handleTableEmptyClick = useCallback(() => {
        if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy) {
            return;
        }

        if (turnPhase === "RESOLVE_DRAW") {
            if (!pendingDrawnCard) {
                return;
            }

            const nextState = resolvePendingDrawToTable(gameState, 0);
            clearDragState();
            persistState(nextState);
            return;
        }

        if (turnPhase !== "PLAY" || !selectedCard) {
            return;
        }

        const nextState = resolvePlayMove(gameState, 0, {
            cardPlayed: selectedCard.id,
            cardTaken: null,
        });

        setSelectedCard(null);
        setMatchingCards([]);
        persistState(nextState);
    }, [aiBusy, clearDragState, currentTurn, gameState, gameStatus, observerMode, pendingDrawnCard, persistState, selectedCard, turnPhase]);

    const handleDiscardSelectedCard = useCallback(() => {
        if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy || turnPhase !== "PLAY" || !selectedCard) {
            return;
        }

        const nextState = resolvePlayMove(gameState, 0, {
            cardPlayed: selectedCard.id,
            cardTaken: null,
        });

        setSelectedCard(null);
        setMatchingCards([]);
        persistState(nextState);
    }, [aiBusy, currentTurn, gameState, gameStatus, observerMode, persistState, selectedCard, turnPhase]);

    const handleDiscardPendingDraw = useCallback(() => {
        if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || aiBusy || turnPhase !== "RESOLVE_DRAW" || !pendingDrawnCard) {
            return;
        }

        const nextState = resolvePendingDrawToTable(gameState, 0);
        clearDragState();
        persistState(nextState);
    }, [aiBusy, clearDragState, currentTurn, gameState, gameStatus, observerMode, pendingDrawnCard, persistState, turnPhase]);

    const handleCardDragEnd = useCallback(() => {
        clearDragState();
    }, [clearDragState]);

    const handleDraw = useCallback(() => {
        if (gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || turnPhase !== "DRAW" || aiBusy) {
            return;
        }

        const nextState = resolveDrawMove(gameState, 0, { autoResolve: false });
        setSelectedCard(null);
        setMatchingCards([]);
        clearDragState();
        persistState(nextState);
    }, [aiBusy, clearDragState, currentTurn, gameState, gameStatus, observerMode, persistState, turnPhase]);

    const handleContinueAfterAi = useCallback(() => {
        if (!isAiReviewPhase || aiBusy || !aiReviewNextTurn) {
            return;
        }

        persistState({
            ...gameState,
            currentTurn: aiReviewNextTurn,
            turnPhase: "PLAY",
            pendingDrawnCard: null,
            reviewActorName: null,
            reviewNextTurn: null,
        });
    }, [aiBusy, aiReviewNextTurn, gameState, isAiReviewPhase, persistState]);

    useEffect(() => {
        const actorIndex = observerMode && currentTurn === "PLAYER" ? 0 : currentTurn === "CPU" ? 1 : null;
        const shouldRunAi = actorIndex != null && (observerMode || actorIndex === 1);

        if (tutorialOpen || gameStatus !== "IN_PROGRESS" || !shouldRunAi || turnPhase !== "PLAY" || aiRunningRef.current) {
            return;
        }

        const turnRequestId = aiTurnRequestRef.current + 1;
        aiTurnRequestRef.current = turnRequestId;
        aiRunningRef.current = true;

        const sourceState = latestGameStateRef.current;
        if (!sourceState) {
            aiRunningRef.current = false;
            return;
        }

        const actor = sourceState.players?.[actorIndex];
        if (!actor || actor.hand.length === 0) {
            aiRunningRef.current = false;
            void persistState({
                ...sourceState,
                currentTurn: getActorLabel(actorIndex === 0 ? 1 : 0),
                turnPhase: "PLAY",
                turnIndex: (sourceState.turnIndex || 0) + 1,
            }, { sync: true });
            return;
        }

        const runAiTurn = async () => {
            setAiBusy(true);
            try {
                const actorAlgorithmType = actorIndex === 0 ? playerAiAlgorithmType : aiAlgorithmType;
                const actorName = actorIndex === 0 ? playerAvatar?.name || "IA 1" : opponentLabel;
                const decision = await decideAiMove({
                    algorithmType: actorAlgorithmType,
                    turnIndex: sourceState.turnIndex || 0,
                    hand: actor.hand.map(serializeCard),
                    tableCards: sourceState.tableCards.map(serializeCard),
                    capturedCards: actor.capturedCards.map(serializeCard),
                    turnPhase,
                    gameMode: sourceState.gameMode || matchSnapshot?.gameMode || "ADVANCED",
                    captureRequired,
                    drawPileSize: sourceState.drawPile.length,
                }).catch(() => ({
                    status: "ERROR",
                    reason: "Servidor da IA indisponível. Foi usada uma jogada local.",
                }));

                if (!mountedRef.current || turnRequestId !== aiTurnRequestRef.current) {
                    return;
                }

                if (researchMode) {
                    setAiResearchTrace({
                        actorName,
                        reason: decision?.reason,
                        trace: decision?.trace ?? null,
                    });
                }

                const move = decision?.status === "SUCCESS" && decision.move?.cardPlayed
                    ? decision.move
                    : fallbackMove(sourceState, actorIndex);

                if (!move) {
                    return;
                }

                const sleep = async (ms) => {
                    await new Promise(resolve => setTimeout(resolve, ms));
                    // An already-running AI animation waits while the player reads the guide.
                    while (tutorialOpenRef.current && mountedRef.current) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }
                };
                const chooseSafeMove = (state, candidate) => {
                    const attempted = candidate ? resolvePlayMove(state, actorIndex, candidate) : state;
                    if (attempted !== state) {
                        return attempted;
                    }

                    const fallback = fallbackMove(state, actorIndex);
                    if (!fallback) {
                        return state;
                    }

                    const retry = resolvePlayMove(state, actorIndex, fallback);
                    return retry === state ? state : retry;
                };

                setAiMovePreview({
                    move,
                    stage: "play",
                    actorName,
                    cardId: move.cardPlayed,
                    title: `${actorName} vai jogar`,
                    description: `Selecionou ${formatCardLabel(move.cardPlayed)} da mão.`,
                });
                await sleep(observerMode ? 1400 : 1000);
                if (!mountedRef.current || turnRequestId !== aiTurnRequestRef.current) {
                    return;
                }

                const afterPlay = chooseSafeMove(sourceState, move);
                await persistState(afterPlay, { sync: afterPlay.status === "FINISHED" });
                if (afterPlay.status === "FINISHED") {
                    return;
                }

                const drawnCard = afterPlay.drawPile?.[0] ?? null;
                setAiMovePreview({
                    move,
                    stage: "draw",
                    actorName,
                    cardId: drawnCard?.id ?? null,
                    title: drawnCard ? `${actorName} comprou uma carta` : `${actorName} não tinha carta para comprar`,
                    description: drawnCard
                        ? `Carta comprada: ${drawnCard.name || drawnCard.id}.`
                        : "O monte acabou e o turno terminou.",
                });
                await sleep(observerMode ? 1400 : 1000);
                if (!mountedRef.current || turnRequestId !== aiTurnRequestRef.current) {
                    return;
                }

                const pauseAfterAiTurn = (nextState) => {
                    const shouldPauseForResearch = researchMode;

                    if (
                        !shouldPauseForResearch
                        || nextState.status !== "IN_PROGRESS"
                        || nextState.turnPhase !== "PLAY"
                    ) {
                        return nextState;
                    }

                    return {
                        ...nextState,
                        reviewActorName: actorName,
                        reviewNextTurn: nextState.currentTurn,
                        currentTurn: getActorLabel(actorIndex),
                        turnPhase: "AI_REVIEW",
                    };
                };

                const pendingDrawResolution = resolveDrawMove(afterPlay, actorIndex, { autoResolve: false });
                const shouldCaptureDraw = pendingDrawResolution.turnPhase === "RESOLVE_DRAW"
                    && shouldAiCaptureDrawnCard(drawnCard, pendingDrawResolution.tableCards);

                const afterDraw = pendingDrawResolution.turnPhase === "RESOLVE_DRAW"
                    ? (
                        shouldCaptureDraw && pendingDrawResolution.tableCards?.some((card) => card.month === drawnCard?.month)
                            ? resolvePendingDrawCapture(
                                pendingDrawResolution,
                                actorIndex,
                                pendingDrawResolution.tableCards.find((card) => card.month === drawnCard?.month)
                            )
                            : resolvePendingDrawToTable(pendingDrawResolution, actorIndex)
                    )
                    : pendingDrawResolution;

                const afterDrawActor = afterDraw.players?.[actorIndex];
                const beforeDrawActor = afterPlay.players?.[actorIndex];
                const capturedAfterDraw = afterDrawActor?.capturedCards?.length ?? 0;
                const capturedBeforeDraw = beforeDrawActor?.capturedCards?.length ?? 0;
                const wasCaptured = capturedAfterDraw > capturedBeforeDraw;
                const placedOnTable = !wasCaptured && (afterDraw.tableCards?.some((card) => card.id === drawnCard?.id) ?? false);

                setAiMovePreview({
                    move,
                    stage: "resolve",
                    actorName,
                    cardId: drawnCard?.id ?? move.cardPlayed,
                    title: wasCaptured
                        ? `${actorName} capturou a carta comprada`
                        : placedOnTable
                            ? `${actorName} colocou a carta na mesa`
                            : `${actorName} concluiu o turno`,
                    description: wasCaptured
                        ? "A carta comprada combinou com a mesa e virou captura."
                        : placedOnTable
                            ? "A carta comprada não combinou e foi para a mesa."
                            : "A sequência foi finalizada.",
                });
                await sleep(observerMode ? 900 : 700);
                if (!mountedRef.current || turnRequestId !== aiTurnRequestRef.current) {
                    return;
                }

                if (afterDraw === afterPlay) {
                    await persistState(pauseAfterAiTurn({
                        ...afterPlay,
                        pendingDrawnCard: null,
                        currentTurn: getActorLabel(actorIndex === 0 ? 1 : 0),
                        turnPhase: "PLAY",
                    }), { sync: true });
                } else {
                    await persistState(pauseAfterAiTurn(afterDraw), { sync: true });
                }
            } finally {
                if (turnRequestId === aiTurnRequestRef.current) {
                    aiRunningRef.current = false;
                }

                if (mountedRef.current && turnRequestId === aiTurnRequestRef.current) {
                    setAiMovePreview(null);
                    setSelectedCard(null);
                    setMatchingCards([]);
                    setAiBusy(false);
                }
            }
        };

        void runAiTurn();
    }, [aiAlgorithmType, captureRequired, currentTurn, gameStatus, matchSnapshot?.gameMode, observerMode, opponentLabel, persistState, playerAiAlgorithmType, playerAvatar?.name, researchMode, turnPhase, tutorialOpen]);

    const player = gameState.players?.[0] || { capturedCards: [], hand: [] };
    const opponent = gameState.players?.[1] || { capturedCards: [], hand: [] };

    const playerScoreResult = computeKoiKoiScore(player.capturedCards);
    const opponentScoreResult = computeKoiKoiScore(opponent.capturedCards);
    const playerScore = playerScoreResult.score;
    const opponentScore = opponentScoreResult.score;
    const specialVictoryYaku = gameState.specialVictoryYaku
        || getSpecialVictoryYaku(player.capturedCards)?.name
        || getSpecialVictoryYaku(opponent.capturedCards)?.name
        || null;
    const playerName = playerLabel;
    const gameOverSummary = getGameOverSummary(playerScore, opponentScore, playerName, opponentLabel, turnPhase, specialVictoryYaku);

    return (
        <div className="game-layout">
            <div className="game-board">
                <div className="opponent-row">
                    {opponentAvatar?.image ? (
                        <div className="row-avatar opponent-info">
                            <img src={opponentAvatar.image} alt={opponentLabel} />
                            <div className="row-avatar-name">{opponentLabel}</div>
                        </div>
                    ) : null}
                    <Hand cards={opponent.hand} isOpponent revealCards={observerMode} label="" />
                </div>

                <div className={`center-row${pendingDrawnCard ? " has-pending-draw" : ""}`}>
                    <div className="left-rail draw-and-pending" data-tour="draw-pile">
                        <DrawPile
                            cardsRemaining={gameState.drawPile.length}
                            onDraw={handleDraw}
                            disabled={gameStatus !== "IN_PROGRESS" || observerMode || currentTurn !== "PLAYER" || turnPhase !== "DRAW" || aiBusy}
                        />
                    </div>
                    {pendingDrawnCard ? (
                        <div className="pending-drawn-card-slot">
                            <Card
                                image={pendingDrawnCard.image}
                                alt={pendingDrawnCard.name}
                                size="normal"
                                selected
                                draggable={canDragCards}
                                isDragging={draggingCardId === pendingDrawnCard.id}
                                onClick={() => {
                                    const nextState = resolvePendingDrawToTable(gameState, 0);
                                    clearDragState();
                                    persistState(nextState);
                                }}
                                onDragStart={(event) => handleCardDragStart(pendingDrawnCard, event)}
                                onDragEnd={handleCardDragEnd}
                            />
                        </div>
                    ) : null}
                    <Table
                        tableCards={gameState.tableCards}
                        onTableCardClick={handleTableCardClick}
                        highlightedCards={turnPhase === "RESOLVE_DRAW" ? pendingMatches.map(card => card.id) : matchingCards}
                        onEmptyClick={handleTableEmptyClick}
                        onTableDragOver={handleTableDragOver}
                        onTableDrop={handleTableDrop}
                        onTableCardDrop={handleTableCardDrop}
                        onTableCardDragOver={handleTableCardDragOver}
                        isDraggingCard={Boolean(draggingCardId)}
                    />
                </div>

                {aiMovePreview ? (
                    <div className={`ai-move-preview ai-stage-${aiMovePreview.stage}`}>
                        <Card
                            image={aiPreviewCard?.image}
                            alt={aiPreviewCard?.name || aiMovePreview.title || "IA"}
                            size="normal"
                            selected
                            isDragging
                        />
                        {aiMovePreview.description ? (
                            <div className="ai-move-preview-caption">{aiMovePreview.description}</div>
                        ) : null}
                    </div>
                ) : null}

                {researchMode && aiResearchTrace?.trace ? (
                    <aside
                        className={`ai-research-panel ${researchPanelDragging ? "dragging" : ""}`}
                        style={researchPanelStyle}
                        aria-live="polite"
                    >
                        <div
                            className="ai-research-header"
                            onPointerDown={handleResearchPanelPointerDown}
                            onPointerMove={handleResearchPanelPointerMove}
                            onPointerUp={stopResearchPanelDrag}
                            onPointerCancel={stopResearchPanelDrag}
                        >
                            <span>{aiResearchTrace.actorName || "Modo pesquisa"}</span>
                            <strong>{aiResearchTrace.trace.algorithmType}</strong>
                        </div>
                        <p>{aiResearchTrace.trace.summary || aiResearchTrace.reason}</p>
                        <div className="ai-research-metrics">
                            {Object.entries(aiResearchTrace.trace.metrics || {}).map(([key, value]) => (
                                <span key={key}>
                                    {key}
                                    <strong>{String(value)}</strong>
                                </span>
                            ))}
                        </div>
                        <div className="ai-research-branches">
                            {(aiResearchTrace.trace.steps || []).slice(0, 6).map((step, index) => (
                                <div className="ai-research-branch" key={`${step.cardPlayed}-${step.cardTaken}-${index}`}>
                                    <div className="branch-mainline">
                                        <strong>{step.label}</strong>
                                        <span>{formatTraceCard(step.cardPlayed)} -> {formatTraceCard(step.cardTaken)}</span>
                                    </div>
                                    <div className="branch-stats">
                                        <span>{step.moveType}</span>
                                        <span>score {formatTraceValue(step.score) ?? 0}</span>
                                        {step.visits != null ? <span>{step.visits} visitas</span> : null}
                                        {step.value != null ? <span>valor {formatTraceValue(step.value)}</span> : null}
                                    </div>
                                    {step.note ? <small>{step.note}</small> : null}
                                    {Array.isArray(step.children) && step.children.length > 0 ? (
                                        <div className="branch-children">
                                            {step.children.slice(0, 3).map((child, childIndex) => (
                                                <span key={`${child.cardPlayed}-${child.cardTaken}-${childIndex}`}>
                                                    {formatTraceCard(child.cardPlayed)} / valor {formatTraceValue(child.value) ?? 0}
                                                </span>
                                            ))}
                                        </div>
                                    ) : null}
                                </div>
                            ))}
                        </div>
                    </aside>
                ) : null}

                {isAiReviewPhase ? (
                    <div className="ai-review-prompt" role="status" aria-live="polite">
                        <div>
                            <strong>{gameState.reviewActorName || opponentLabel} terminou a jogada</strong>
                            <span>
                                {observerMode
                                    ? "Modo pesquisa: confira o tabuleiro, capturas e pensamento antes da proxima IA agir."
                                    : "Confira o tabuleiro, capturas e pensamento da IA antes de continuar."}
                            </span>
                        </div>
                        <button type="button" onClick={handleContinueAfterAi} disabled={aiBusy}>
                            {observerMode ? "Prosseguir para proxima IA" : "Prosseguir para minha vez"}
                        </button>
                    </div>
                ) : null}

                {gameStatus !== "IN_PROGRESS" ? (
                    <div className="game-over-overlay" role="status" aria-live="polite">
                        <section className="game-over-panel">
                            <div className="game-over-kicker">{gameOverSummary.title}</div>
                            <h2>{gameOverSummary.result}</h2>
                            <p>{gameOverSummary.reason}</p>
                            <div className="game-over-scoreline">
                                <span>
                                    {playerName}
                                    <strong>{playerScore}</strong>
                                </span>
                                <span>
                                    {opponentLabel}
                                    <strong>{opponentScore}</strong>
                                </span>
                            </div>
                            <div className="game-over-actions">
                                <button type="button" className="game-over-button secondary" onClick={onReturnHome}>
                                    Voltar a tela inicial
                                </button>
                                <button type="button" className="game-over-button primary" onClick={onRematch}>
                                    Revanche
                                </button>
                            </div>
                        </section>
                    </div>
                ) : null}

                <div className="player-row">
                    {!turnGuideHidden ? (
                        <div className="player-turn-guide" data-tour="turn-guide" role="status" aria-live="polite">
                            <div className="turn-guide-copy compact">
                                <span className="turn-guide-kicker">{turnGuide.kicker}</span>
                                <strong>{turnGuide.title}</strong>
                                <p>{turnGuide.detail}</p>
                            </div>
                            <div className="turn-guide-actions">
                                <button type="button" className="turn-guide-hide-button" onClick={hideTurnGuide}>
                                    Ocultar dica
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button type="button" className="player-turn-guide-toggle" data-tour="turn-guide" onClick={showTurnGuide}>
                            Mostrar dica
                        </button>
                    )}
                    <div className="player-action-bar" aria-label="Acoes da carta selecionada">
                        {turnPhase === "PLAY" && selectedCard ? (
                            <button
                                type="button"
                                className="player-action-button secondary"
                                onClick={handleDiscardSelectedCard}
                            >
                                Descartar na mesa
                            </button>
                        ) : null}
                        {turnPhase === "RESOLVE_DRAW" && pendingDrawnCard ? (
                            <button
                                type="button"
                                className="player-action-button secondary"
                                onClick={handleDiscardPendingDraw}
                            >
                                Descartar compra
                            </button>
                        ) : null}
                    </div>
                    <Hand
                        cards={player.hand}
                        selectedCard={selectedCard}
                        onCardClick={handleCardSelect}
                        onCardDragStart={handleCardDragStart}
                        onCardDragEnd={handleCardDragEnd}
                        draggingCardId={draggingCardId}
                        label=""
                    />
                    <div className="row-avatar player-info">
                        {playerAvatar?.image ? (
                            <img src={playerAvatar.image} referrerPolicy="no-referrer" alt={playerLabel} />
                        ) : null}
                        <div className="row-avatar-name">{playerLabel}</div>
                    </div>
                </div>
            </div>

            <ScoreBoard
                opponentScore={opponentScore}
                playerScore={playerScore}
                opponentCaptured={opponent.capturedCards}
                playerCaptured={player.capturedCards}
                opponentYaku={opponentScoreResult.yakuDetails}
                playerYaku={playerScoreResult.yakuDetails}
                opponentName={opponentLabel}
                playerName={playerName}
            />
        </div>
    );
}
