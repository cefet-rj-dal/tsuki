import React from "react";
import { useNavigate } from "react-router-dom";
import GameGuide from "../../components/game-guide/GameGuide";
import Navbar from "../../components/navbar/Navbar";
import Ranking from "../../components/ranking/Ranking";
import CreateNewGame from "../../components/create-new-game/CreateNewGame";
import { Button, Link } from "@mui/material"
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import useAuthStore from "../../zustand/auth/auth";
import { useGameStore } from "../../zustand/game/game";
import { useNotification } from "../../utils/NotificationContext";

import "./Homepage.css";

export default function Homepage() {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const createMatch = useGameStore((state) => state.createMatch);
    const { showNotification } = useNotification();

    return (
        <div>
            <Navbar />
            <div className="container-homepage">
                <div className="container-left">
                    <div className="container-create-new-game">
                        <CreateNewGame
                            onContinue={async (avatar) => {
                                if (avatar.mode === "AI_VS_AI") {
                                    const match = await createMatch({
                                        algorithmType: avatar.challenger?.algorithmType,
                                        opponentName: avatar.challenger?.name,
                                        userId: user?.userId,
                                        balancedDeals: avatar.balancedDeals,
                                    });

                                    if (!match?.matchId) {
                                        showNotification("Nao foi possivel iniciar o duelo IA vs IA.", "error");
                                        return;
                                    }

                                    navigate("/play", {
                                        state: {
                                            avatar,
                                            matchId: match.matchId,
                                        },
                                    });
                                    return;
                                }

                                const match = await createMatch({
                                    algorithmType: avatar.algorithmType,
                                    opponentName: avatar.name,
                                    userId: user?.userId,
                                    balancedDeals: avatar.balancedDeals,
                                });

                                if (!match?.matchId) {
                                    showNotification("Nao foi possivel iniciar a partida.", "error");
                                    return;
                                }

                                navigate("/play", {
                                    state: {
                                        avatar,
                                        matchId: match?.matchId,
                                    },
                                });
                            }}
                        />
                    </div>
                    <div className="homepage-admin-access"><GameGuide /></div>
                    {user?.role === 'ADMIN_PLAYER' && (
                        <div className="homepage-admin-access">
                            <Button className="area-switch-button" startIcon={<SettingsOutlinedIcon />}
                                onClick={() => navigate('/admin')}>
                                Painel administrativo
                            </Button>
                        </div>
                    )}
                    <div className="credits">
                        Feito com {'\u2764\ufe0f'} por{" "}
                        <Link href="https://www.linkedin.com/in/anacarolinasa" target="_blank" className="lp-link">
                            Ana Carolina
                        </Link>{" "}
                        |{" "}
                        <Link href="https://eic.cefet-rj.br/~dal/" target="_blank" className="lp-link">
                            DAL
                        </Link>
                    </div>
                </div>
                <div className="container-ranking">
                    <Ranking />
                </div>
            </div>

        </div>
    );
}


