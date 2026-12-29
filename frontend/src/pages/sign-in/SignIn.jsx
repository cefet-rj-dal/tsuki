import { Alert, Box, Button, CircularProgress, Link, Tooltip } from "@mui/material";
import { useEffect, useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import Input from "../../components/input/Input";
import useAuthStore from "../../zustand/auth/auth";
import { useNotification } from "../../utils/NotificationContext";
import "./SignIn.css";

export default function SignIn() {
    const navigate = useNavigate();

    const validationSchema = Yup.object({
        email: Yup.string()
            .required("O e-mail é obrigatório.")
            .email("Informe um e-mail válido."),
        password: Yup.string().required("A senha é obrigatória."),
    });

    const initialValues = {
        email: "",
        password: "",
    };

    const { login, loginWithGoogle, loading, error, prepareAuth } = useAuthStore();
    useEffect(() => { prepareAuth?.(); }, [prepareAuth]);
    const [slowRequest, setSlowRequest] = useState(false);
    const { showNotification } = useNotification();

    useEffect(() => {
        setSlowRequest(false);
        if (!loading) return;
        const timer = setTimeout(() => setSlowRequest(true), 6000);
        return () => clearTimeout(timer);
    }, [loading]);

    const handleSubmit = async (values) => {
        if (useAuthStore.getState().loading) return;
        try {
            const response = await login(values.email, values.password);
            if (response) {
                showNotification("Login realizado com sucesso!", "success");
                navigate(response.user?.role === "ADMIN" ? "/admin" : "/home");
            } else {
                showNotification(useAuthStore.getState().error || "Não foi possível entrar. Tente novamente.", "error");
            }
        } catch (error) {
            showNotification("Erro ao tentar fazer login.", "error");
        }
    };

    const handleGoogleLogin = async () => {
        if (useAuthStore.getState().loading) return;
        try {
            const response = await loginWithGoogle();
            if (response) {
                showNotification("Login com Google realizado!", "success");
                navigate(response.user?.role === "ADMIN" ? "/admin" : "/home");
            } else {
                showNotification(useAuthStore.getState().error || "Erro no login com Google.", "error");
            }
        } catch (error) {
            showNotification("Erro no login com Google.", "error");
        }
    };

    return (
        <div>
            <div className="lp-container">
                <Box className="lp-box">
                    <Box sx={{ width: "100%", position: "relative", display: "flex", justifyContent: "center" }}>
                        <div className="lp-title"></div>
                    </Box>
                    <div className="signup-subtitle">ENTRAR</div>

                    <Box className="box-form">
                        <Formik initialValues={initialValues} validationSchema={validationSchema} onSubmit={handleSubmit}>
                            {({ isSubmitting }) => (
                                <Form style={{ width: "100%" }} aria-busy={loading}>
                                    <Input
                                        name="email"
                                        label="E-mail"
                                        placeholder="Digite seu e-mail"
                                        type="email"
                                        size="small"
                                        autoComplete="username"
                                        disabled={loading}
                                    />
                                    <Input
                                        name="password"
                                        label="Senha"
                                        placeholder="Digite sua senha"
                                        type="password"
                                        size="small"
                                        autoComplete="current-password"
                                        disabled={loading}
                                    />

                                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                                    {loading && (
                                        <Alert severity="info" role="status" sx={{ mb: 2 }}>
                                            {slowRequest
                                                ? "Estamos preparando seu acesso. No primeiro acesso após um período sem uso, isso pode levar alguns minutos. Aguarde nesta página."
                                                : "Conectando para entrar na sua conta…"}
                                        </Alert>
                                    )}

                                    <Box component="div" className="btn-signUp-div" sx={{ marginTop: "20px" }}>
                                        <Button
                                            type="submit"
                                            className="lp-button"
                                            variant="contained"
                                            size="large"
                                            disabled={loading || isSubmitting}
                                            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
                                        >
                                            {loading ? "Entrando…" : "Entrar"}
                                        </Button>
                                    </Box>
                                    <Box component="div" className="btn-signUp-div" sx={{ marginTop: "12px" }}>
                                        <Tooltip title="Entrar com Google" arrow>
                                            <span>
                                            <Button
                                                type="button"
                                                className="google-button-icon"
                                                variant="text"
                                                size="large"
                                                onClick={handleGoogleLogin}
                                                aria-label="Entrar com Google"
                                                disabled={loading || isSubmitting}
                                            >
                                                <span className="google-icon" aria-hidden="true">
                                                    <svg viewBox="0 0 48 48" role="img">
                                                        <path fill="#EA4335" d="M24 9.5c3.5 0 6.1 1.5 7.5 2.8l5.1-5.1C33.6 4.1 29.3 2 24 2 14.7 2 6.8 7.4 3 15.2l6.6 5.1C11.1 14 17 9.5 24 9.5z"/>
                                                        <path fill="#4285F4" d="M46 24.5c0-1.6-.1-2.8-.4-4.1H24v7.7h12.6c-.3 2-1.6 5-4.5 7.1l6.9 5.3C43 36.7 46 31.2 46 24.5z"/>
                                                        <path fill="#FBBC05" d="M9.6 28.9c-.4-1.2-.7-2.4-.7-3.7s.3-2.5.7-3.7L3 16.4C1.1 19.3 0 22.7 0 25.2s1.1 5.9 3 8.8l6.6-5.1z"/>
                                                        <path fill="#34A853" d="M24 48c5.3 0 9.8-1.8 13-4.9l-6.9-5.3c-1.8 1.2-4.1 2-6.1 2-7 0-12.9-4.5-14.4-10.7L3 34c3.8 7.8 11.7 14 21 14z"/>
                                                    </svg>
                                                </span>
                                            </Button>
                                            </span>
                                        </Tooltip>
                                    </Box>
                                    <div className="label-ToSignIn">
                                        Ainda não possui conta?{" "}
                                        <Link component={RouterLink} to="/signup" className="lp-link">
                                            Cadastre-se
                                        </Link>
                                    </div>
                                </Form>
                            )}
                        </Formik>
                    </Box>

                    <div className="lp-icon-container"></div>
                    <div className="lp-credit">
                        Feito com ❤️ por{" "}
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





