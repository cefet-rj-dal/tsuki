import { Box, Button, Stack, Link } from "@mui/material";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

export default function LandingPage() {
    const navigate = useNavigate();

    const handleNavigateToTutorial = () => {
        window.open("https://www.youtube.com/watch?v=HTsBeHOFxyk", "_blank");
    };

    const handleNavigateToSemConta = () => {
        navigate("/play-without-account");
    };

    return (
        <div>
            <div className="lp-container">
                <Box className="lp-box">
                    <Box sx={{ width: "100%", position: "relative", display: "flex", justifyContent: "center" }}>
                        <div className="lp-title"></div>
                        <Button
                            data-tour="login-entry"
                            variant="contained"
                            className="lp-button-entrar"
                            sx={{ position: "absolute", top: 20, right: 20 }}
                            onClick={() => navigate("/signin")}
                        >
                            Entrar
                        </Button>
                    </Box>

                    <div className="lp-subtitle">
                        Seja bem-vindo! Crie uma conta para entrar no sistema de ranking ou
                        continue sem uma conta para jogar casualmente.
                    </div>

                    <Stack spacing={2} sx={{ marginTop: "30px", width: "70%" }}>
                        <Button data-tour="guest-entry" variant="contained" className="lp-button" onClick={handleNavigateToSemConta}>
                            Jogar sem conta
                        </Button>
                        <Button variant="contained" className="lp-button" onClick={handleNavigateToTutorial}>
                            Tutorial
                        </Button>
                    </Stack>

                    <div className="lp-icon-container"></div>
                    <div className="lp-credit">
                        Feito com {'\u2764\ufe0f'} por{" "}
                        <Link href="https://www.linkedin.com/in/anacarolinasa" target="_blank" className="lp-link">
                            Ana Carolina
                        </Link>
                        {" | "}
                        <Link href="https://eic.cefet-rj.br/~dal/" target="_blank" className="lp-link">
                            DAL
                        </Link>
                    </div>
                </Box>
            </div>
        </div>
    );
}

