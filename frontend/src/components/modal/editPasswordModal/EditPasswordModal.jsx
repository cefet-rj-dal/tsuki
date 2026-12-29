import React from "react";
import { Box, Button, List, ListItem, ListItemText } from "@mui/material";
import { Lock } from "lucide-react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import Input from "../../input/Input";
import Modal from "../Modal";
import "./EditPasswordModal.css";

const validationSchema = Yup.object().shape({
    currentPassword: Yup.string().required("Informe sua senha atual."),
    newPassword: Yup.string()
        .required("Informe a nova senha.")
        .min(8, "A nova senha deve ter ao menos 8 caracteres.")
        .matches(/[a-z]/, "A nova senha deve conter letra minuscula.")
        .matches(/[A-Z]/, "A nova senha deve conter letra maiuscula.")
        .matches(/\d/, "A nova senha deve conter numero.")
        .matches(/[^a-zA-Z0-9]/, "A nova senha deve conter caractere especial."),
    confirmNewPassword: Yup.string()
        .required("Confirme a nova senha.")
        .oneOf([Yup.ref("newPassword")], "As senhas nao coincidem."),
});

const initialValues = {
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
};

export default function EditPasswordModal({ isOpen, onClose, onSave, loading }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Alterar Senha">
            <Formik
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={async (values, { resetForm, setSubmitting }) => {
                    try {
                        await onSave(values.currentPassword, values.newPassword);
                        resetForm();
                        onClose();
                    } catch (error) {
                        // Error feedback is handled by parent notification.
                    } finally {
                        setSubmitting(false);
                    }
                }}
            >
                {({ values, isSubmitting, resetForm }) => (
                    <Form>
                        <Box className="edit-password-container">
                            <Box className="edit-password-icon-wrapper">
                                <Box className="edit-password-icon-circle">
                                    <Lock size={24} style={{ color: "#ef4444" }} />
                                </Box>
                            </Box>

                            <Box>
                                <label className="edit-password-label">Senha atual:</label>
                                <Input
                                    name="currentPassword"
                                    type="password"
                                    placeholder="Digite sua senha atual"
                                    className="edit-password-textfield"
                                />
                            </Box>

                            <Box>
                                <label className="edit-password-label">Nova senha:</label>
                                <Input
                                    name="newPassword"
                                    type="password"
                                    placeholder="Digite sua nova senha"
                                    className="edit-password-textfield"
                                />
                            </Box>

                            <Box>
                                <label className="edit-password-label">Confirmar nova senha:</label>
                                <Input
                                    name="confirmNewPassword"
                                    type="password"
                                    placeholder="Confirme sua nova senha"
                                    className="edit-password-textfield"
                                />
                            </Box>

                            <Box className="edit-password-rules-box">
                                <p className="edit-password-rules-title">Regras da senha:</p>
                                <List dense className="edit-password-rules-list">
                                    <ListItem>
                                        <ListItemText primary="• Minimo de 8 caracteres" />
                                    </ListItem>
                                    <ListItem>
                                        <ListItemText primary="• Letra maiuscula, minuscula e numero" />
                                    </ListItem>
                                    <ListItem>
                                        <ListItemText primary="• Pelo menos 1 caractere especial" />
                                    </ListItem>
                                </List>
                            </Box>

                            <Box className="edit-password-actions">
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    className="modal-button-cancel"
                                    onClick={() => {
                                        resetForm();
                                        onClose();
                                    }}
                                    disabled={isSubmitting || loading}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    type="submit"
                                    className="modal-button-save"
                                    disabled={isSubmitting || loading}
                                >
                                    {isSubmitting || loading ? "Salvando..." : "Salvar"}
                                </Button>
                            </Box>
                        </Box>
                    </Form>
                )}
            </Formik>
        </Modal>
    );
}
