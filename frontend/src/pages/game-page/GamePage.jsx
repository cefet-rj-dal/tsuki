import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useAuthStore from "../../zustand/auth/auth";
import Navbar from "../../components/navbar/Navbar";
import GameLayout from "../../game/page/GameLayout";
import { useGameStore } from "../../zustand/game/game";
import { resolveAvatarUrl } from "../../utils/avatar";
import { useNotification } from "../../utils/NotificationContext";

export default function GamePage() {
    const location = useLocation();
    const navigate = useNavigate();
    const avatar = location.state?.avatar;
    const matchId = location.state?.matchId;
    const observerMode = avatar?.mode === "AI_VS_AI";
    const fetchMatchState = useGameStore((state) => state.fetchMatchState);
    const createMatch = useGameStore((state) => state.createMatch);
    const authUser = useAuthStore((state) => state.user);
    const { showNotification } = useNotification();
    const [guestRematchKey, setGuestRematchKey] = useState(0);
    const [loadedMatchId, setLoadedMatchId] = useState(null);
    const [loadedMatchState, setLoadedMatchState] = useState(null);
    const playerAvatar = observerMode
        ? avatar
        : authUser?.userName
        ? { name: authUser.userName, image: resolveAvatarUrl(authUser.imgName) }
        : null;
    const opponentGameAvatar = observerMode ? avatar?.challenger : avatar;

    useEffect(() => {
        const className = "game-scroll-lock";
        const root = document.getElementById("root");
        document.body.classList.add(className);
        document.documentElement.classList.add(className);
        if (root) root.classList.add(className);

        return () => {
            document.body.classList.remove(className);
            document.documentElement.classList.remove(className);
            if (root) root.classList.remove(className);
        };
    }, []);

    useEffect(() => {
        if (!matchId) {
            return;
        }

        let active = true;
        setLoadedMatchId(null);
        setLoadedMatchState(null);

        fetchMatchState(matchId).then((snapshot) => {
            if (active) {
                setLoadedMatchId(matchId);
                setLoadedMatchState(snapshot);
            }
        });

        return () => {
            active = false;
        };
    }, [fetchMatchState, matchId]);

    const handleReturnHome = () => {
        navigate(authUser ? "/home" : "/");
    };

    const handleRematch = async () => {
        if (!authUser) {
            setGuestRematchKey((current) => current + 1);
            return;
        }

        if (observerMode) {
            setGuestRematchKey((current) => current + 1);
            return;
        }

        const match = await createMatch({
            algorithmType: avatar?.algorithmType,
            opponentName: avatar?.name,
            userId: authUser.userId,
            balancedDeals: Boolean(avatar?.researchMode && avatar?.balancedDeals),
        });

        if (!match?.matchId) {
            showNotification("Nao foi possivel iniciar a revanche.", "error");
            return;
        }

        navigate("/play", {
            replace: true,
            state: {
                avatar,
                matchId: match.matchId,
            },
        });
    };

    return (
        <div className="game-page-shell">
            <Navbar />

            <div className="container-gamepage">
                <GameLayout
                    key={matchId ?? `guest-${guestRematchKey}`}
                    playerAvatar={playerAvatar}
                    opponentAvatar={opponentGameAvatar}
                    researchMode={Boolean(avatar?.researchMode)}
                    observerMode={observerMode}
                    matchId={matchId}
                    matchSnapshot={loadedMatchId === matchId ? loadedMatchState : null}
                    onReturnHome={handleReturnHome}
                    onRematch={handleRematch}
                />
            </div>
        </div>
    );
}
