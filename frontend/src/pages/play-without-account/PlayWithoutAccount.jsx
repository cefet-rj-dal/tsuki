import React from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/navbar/Navbar";
import CreateNewGame from "../../components/create-new-game/CreateNewGame";
import { Link } from "@mui/material";
import "./PlayWithoutAccount.css";

export default function PlayWithoutAccount() {
    const navigate = useNavigate();

    return (
        <div>
            <Navbar />
            <div className="play-without-account-container">
                <div className="container-create-new-game-without-account">
                    <CreateNewGame
                        onContinue={(avatar) => {
                            navigate("/play-guest", { state: { avatar } });
                        }}
                    />
                </div>
                <div className="credits-without-account">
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
        </div>
    );
}

