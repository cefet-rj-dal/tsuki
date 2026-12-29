import React from 'react';
import { Formik, Form } from 'formik';
import { Button } from '@mui/material';
import { Mail } from 'lucide-react';
import * as Yup from 'yup';
import Input from '../../input/Input';
import Modal from '../Modal';
import './EditEmailModal.css';

const validationSchema = Yup.object().shape({
    email: Yup.string()
        .trim()
        .email('Digite um email válido')
        .required('O email é obrigatório'),
});

const EditEmailModal = ({ isOpen, onClose, currentEmail, onSave }) => {
    const handleSubmit = (values) => {
        onSave(values.email.trim());
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Editar Email">
            <Formik
                initialValues={{ email: currentEmail }}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
            >
                <Form className="modal-form">
                    <div className="modal-icon-wrapper">
                        <div className="modal-icon-circle">
                            <Mail size={24} className="text-red-500" />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="email" className="modal-label">Email:</label>
                        <Input name="email" type="email" placeholder="Digite seu email" />
                    </div>

                    <div className="modal-rules-box">
                        <p className="modal-rules-title">Regras para o email:</p>
                        <ul style={{ margin: 0, padding: 0 }}>
                            <li className="modal-rule-item">Deve ser um email válido</li>
                            <li className="modal-rule-item">Formato: exemplo@dominio.com</li>
                            <li className="modal-rule-item">Sem espaços em branco</li>
                        </ul>
                    </div>

                    <div className="modal-actions">
                        <Button

                            type="button"
                            onClick={onClose}
                            className="modal-button-cancel"

                        >

                            Cancelar

                        </Button>
                        <Button
                            type="submit"
                            className="modal-button-save"
                        >
                            Salvar

                        </Button>
                    </div>
                </Form>
            </Formik>
        </Modal>
    );
};

export default EditEmailModal;
