import { Alert, Box, Button, Link, Avatar, CircularProgress, Tooltip } from "@mui/material";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Input from "../../components/input/Input";
import useUserStore from "../../zustand/user/user";
import useAuthStore from "../../zustand/auth/auth";
import "./SignUp.css";
import { useNotification } from "../../utils/NotificationContext";

export default function SignUp() {
    const navigate = useNavigate();
    const [profileImage, setProfileImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const { createUser, loading: creating } = useUserStore();
    const { loginWithGoogle, loading: googleLoading, prepareAuth } = useAuthStore();
    const loading = creating || googleLoading;
    const [error, setError] = useState(null);
    const [slowRequest, setSlowRequest] = useState(false);
    useEffect(() => { prepareAuth?.(); }, [prepareAuth]);
    useEffect(() => {
        setSlowRequest(false);
        if (!loading) return;
        const timer = setTimeout(() => setSlowRequest(true), 6000);
        return () => clearTimeout(timer);
    }, [loading]);
    const { showNotification } = useNotification();

    const validationSchema = Yup.object({
        email: Yup.string()
            .required("O e-mail é obrigatório.")
            .email("Informe um e-mail válido."),
        userName: Yup.string()
            .required("O nome de usuário é obrigatório.")
            .min(3, "O nome de usuário deve ter pelo menos 3 caracteres.")
            .max(20, "O nome de usuário deve ter no máximo 20 caracteres.")
            .matches(/^[a-zA-Z0-9_]+$/, "Use apenas letras, números e underscore (_)."),
        password: Yup.string()
            .required("A senha é obrigatória.")
            .min(8, "A senha deve ter pelo menos 8 caracteres.")
            .matches(/[a-z]/, "A senha deve conter ao menos uma letra minúscula.")
            .matches(/[A-Z]/, "A senha deve conter ao menos uma letra maiúscula.")
            .matches(/\d/, "A senha deve conter ao menos um número.")
            .matches(/[^a-zA-Z0-9]/, "A senha deve conter ao menos um caractere especial."),
        confirmPassword: Yup.string()
            .required("Confirme sua senha.")
            .oneOf([Yup.ref("password")], "As senhas não coincidem."),
    });

    const initialValues = {
        userName: "",
        email: "",
        password: "",
        confirmPassword: "",
        imgName: "",
    };

    const handleSubmit = async (values) => {
        if (loading) return;
        setError(null);
        const formData = new FormData();
        formData.append("userName", values.userName);
        formData.append("email", values.email);
        formData.append("password", values.password);

        if (profileImage) {
            formData.append("image", profileImage, profileImage.name);
        }

        try {
            await createUser(formData);
            showNotification("Cadastro realizado com sucesso!", "success");
            navigate("/home");
        } catch (err) {
            setError(err.message || "Erro no cadastro.");
            showNotification(err.message || "Erro no cadastro.", "error");
        }
    };

    const handleGoogleSignUp = async () => {
        if (loading) return;
        setError(null);
        try {
            const response = await loginWithGoogle();
            if (response) {
                showNotification("Cadastro com Google realizado!", "success");
                navigate(response.user?.role === "ADMIN" ? "/admin" : "/home");
            } else {
                setError(useAuthStore.getState().error || "Erro no cadastro com Google.");
            }
        } catch (error) {
            setError("Erro no cadastro com Google.");
        }
    };

    const handleImageChange = (event, setFieldValue) => {
        const file = event.target.files[0];
        if (!file) return;

        setProfileImage(file);
        setFieldValue("imgName", file.name);

        const reader = new FileReader();
        reader.onload = () => {
            setPreviewImage(reader.result);
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="signup-page">
            <div className="lp-container">
                <Box className="lp-box">
                    <Box sx={{ width: "100%", position: "relative", display: "flex", justifyContent: "center" }}>
                        <div className="lp-title"></div>
                    </Box>
                    <div className="signup-subtitle">CADASTRO</div>

                    <Box className="box-form">
                        <Formik initialValues={initialValues} validationSchema={validationSchema} onSubmit={handleSubmit}>
                            {({ isSubmitting, setFieldValue }) => (
                                <Form style={{ width: "100%" }} aria-busy={loading}>
                                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "20px", marginTop: "-60px" }}>
                                        <Avatar sx={{ width: 50, height: 50, marginBottom: "10px" }} src={previewImage || "/default-avatar.png"} />
                                        <Button variant="contained" component="label" className="lp-button-img">
                                            Inserir imagem de perfil
                                            <input type="file" name="imgName" hidden accept="image/*" onChange={(event) => handleImageChange(event, setFieldValue)} />
                                        </Button>
                                    </Box>

                                    <Input name="email" label="E-mail" placeholder="Digite seu e-mail" type="email" size="small" />
                                    <Input name="userName" label="Usuário" placeholder="Digite seu usuário" type="text" size="small" />
                                    <Input name="password" label="Senha" placeholder="Digite sua senha" type="password" size="small" />
                                    <Input name="confirmPassword" label="Confirmar senha" placeholder="Confirme sua senha" type="password" size="small" />

                                    {error && <Alert severity="error">{error}</Alert>}
                                    {loading && <Alert severity="info" role="status">{slowRequest
                                        ? "O servidor esta iniciando. Isso pode levar alguns minutos; aguarde nesta pagina."
                                        : "Preparando seu acesso?"}</Alert>}
                                    <Box component="div" className="btn-signUp-div" sx={{ marginTop: "20px" }}>
                                        <Button type="submit" className="lp-button" variant="contained" size="large" disabled={loading || isSubmitting}>
                                            {loading ? <CircularProgress size={24} color="inherit" /> : "Cadastrar"}
                                        </Button>
                                    </Box>

                                    <Box component="div" className="btn-signUp-div" sx={{ marginTop: "12px" }}>
                                        <Tooltip title="Cadastrar com Google" arrow><span>
                                            <Button
                                                type="button"
                                                className="google-button-icon"
                                                variant="text"
                                                size="large"
                                                disabled={loading || isSubmitting}
                                                onClick={handleGoogleSignUp}
                                                aria-label="Cadastrar com Google"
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
                                        </span></Tooltip>
                                    </Box>

                                    <div className="label-ToSignIn">
                                        Já possui conta?{" "}
                                        <Link component={RouterLink} to="/signin" className="lp-link">
                                            Entrar
                                        </Link>
                                    </div>
                                </Form>
                            )}
                        </Formik>
                    </Box>

                    <div className="lp-icon-container-signup"></div>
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





