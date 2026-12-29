import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
} from '@mui/material';
import { X } from 'lucide-react';
import './Modal.css';

const Modal = ({ isOpen, onClose, title, children }) => {
    return (
        <Dialog
            open={isOpen}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                className: 'custom-modal-paper',
            }}
            BackdropProps={{
                className: 'custom-modal-backdrop',
            }}
        >
            <DialogTitle className="modal-title">
                {title}
                <IconButton onClick={onClose} className="modal-close-button">
                    <X size={20} style={{ color: '#6b7280' }} />
                </IconButton>
            </DialogTitle>
            <DialogContent className="modal-content">
                {children}
            </DialogContent>
        </Dialog>
    );
};

export default Modal;
