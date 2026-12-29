import React from 'react';
import {
    Button,
    Box,
    List,
    ListItem,
    ListItemText
} from '@mui/material';
import { User } from 'lucide-react';
import Modal from '../Modal';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import Input from '../../input/Input';
import './EditUsernameModal.css';

const validationSchema = Yup.object().shape({
    username: Yup.string()
        .required('O nome de usuário é obrigatório')
        .min(3, 'O nome de usuário deve ter pelo menos 3 caracteres')
        .max(20, 'O nome de usuário não pode ter mais de 20 caracteres')
        .matches(/^[a-zA-Z0-9_]+$/, 'Use apenas letras, números e underscore (_)')
});

const EditUsernameModal = ({
    isOpen,
    onClose,
    currentUsername,
    onSave
}) => {
    const handleClose = (resetForm) => {
        resetForm();
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Editar Nome de Usuário">
            <Formik
                initialValues={{ username: currentUsername }}
                validationSchema={validationSchema}
                onSubmit={(values, { resetForm }) => {
                    onSave(values.username.trim());
                    onClose();
                    resetForm();
                }}
            >
                {({ values, errors, touched, handleChange, handleBlur, resetForm }) => (
                    <Form>
                        <Box className="edit-username-container">
                            <Box className="edit-username-icon-wrapper">
                                <Box className="edit-username-icon-circle">
                                    <User size={24} style={{ color: '#ef4444' }} />
                                </Box>
                            </Box>

                            <Box>
                                <label className="edit-username-label">
                                    Nome de usuário:
                                </label>
                                <Input
                                    name="username"
                                    type="text"
                                    placeholder="Digite seu nome de usuário"
                                    maxLength={20}
                                    className="edit-username-textfield"
                                />
                                <span className="edit-username-charcount">
                                    {values.username.length}/20 caracteres
                                </span>
                            </Box>

                            <Box className="edit-username-rules-box">
                                <p className="edit-username-rules-title">Regras para o nome:</p>
                                <List dense className="edit-username-rules-list">
                                    <ListItem>
                                        <ListItemText primary="• Entre 3 e 20 caracteres" />
                                    </ListItem>
                                    <ListItem>
                                        <ListItemText primary="• Apenas letras, números e underscore (_)" />
                                    </ListItem>
                                    <ListItem>
                                        <ListItemText primary="• Sem espaços ou caracteres especiais" />
                                    </ListItem>
                                </List>
                            </Box>

                            <Box className="edit-username-actions">
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    onClick={() => handleClose(resetForm)}
                                    className="modal-button-cancel"
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    type="submit"
                                    className="modal-button-save"
                                >
                                    Salvar
                                </Button>
                            </Box>
                        </Box>
                    </Form>
                )}
            </Formik>
        </Modal>
    );
};

export default EditUsernameModal;
