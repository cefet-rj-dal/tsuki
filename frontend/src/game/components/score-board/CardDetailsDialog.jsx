import React, { useId } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';

export default function CardDetailsDialog({ open, onClose, title, cards }) {
    const titleId = useId();
    return <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby={titleId}>
        <DialogTitle id={titleId}>{title}</DialogTitle>
        <DialogContent dividers>
            <div className="capture-detail-grid">
                {cards.map(card => <img key={card.id} src={card.image} alt={card.name || 'Carta Hanafuda'} />)}
            </div>
        </DialogContent>
        <DialogActions><Button onClick={onClose}>Fechar detalhes</Button></DialogActions>
    </Dialog>;
}
