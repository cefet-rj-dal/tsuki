import React, { useEffect, useState } from 'react';
import { Alert, Avatar, Button, IconButton } from '@mui/material';
import { Upload } from 'lucide-react';
import Modal from '../Modal';
import { prepareAvatarUpload, resolveAvatarUrl } from '../../../utils/avatar';
import './EditProfilePhotoModal.css';

const predefinedPhotos = [
    'https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1535268647677-300dbf3d78d1?w=150&h=150&fit=crop&crop=face'
];

const EditProfilePhotoModal = ({
    isOpen,
    onClose,
    currentPhoto,
    onSave
}) => {
    const [selection, setSelection] = useState(null);
    const [filePreview, setFilePreview] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!(selection instanceof File)) return;
        const url = URL.createObjectURL(selection);
        setFilePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [selection]);

    const preview = selection instanceof File ? filePreview : selection || resolveAvatarUrl(currentPhoto);

    const selectPhoto = (photo) => {
        setSelection(photo);
        setError('');
    };

    const handleSave = async () => {
        setIsSaving(true);
        setError('');
        try {
            const file = await prepareAvatarUpload(selection);
            await onSave(file);
            onClose();
        } catch (saveError) {
            setError(saveError.message || 'Não foi possível salvar a foto. Tente novamente.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={isSaving ? undefined : onClose} title="Editar Foto de Perfil">
            <div className="edit-photo-container">
                <div className="edit-photo-preview-wrapper">
                    <div className="edit-photo-preview-circle">
                        <Avatar
                            src={preview || undefined}
                            alt="Prévia da foto de perfil"
                            slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
                            sx={{ width: '100%', height: '100%' }}
                        />
                    </div>
                </div>

                <div className="edit-photo-section">
                    <p className="edit-photo-label">Escolha uma foto predefinida:</p>
                    <div className="edit-photo-grid">
                        {predefinedPhotos.map((photo, index) => (
                            <IconButton
                                key={index}
                                onClick={() => selectPhoto(photo)}
                                disabled={isSaving}
                                aria-label={`Foto predefinida ${index + 1}`}
                                aria-pressed={selection === photo}
                                className={`edit-photo-option ${selection === photo ? 'selected' : ''}`}
                            >
                                <img src={photo} alt={`Opção ${index + 1}`} />
                            </IconButton>
                        ))}
                    </div>
                </div>

                <div className="edit-photo-section">
                    <p className="edit-photo-label">Ou faça upload de uma nova foto:</p>
                    <Button
                        component="label"
                        fullWidth
                        variant="outlined"
                        className="edit-photo-upload-button"
                        disabled={isSaving}
                    >
                        <Upload size={20} />
                        Escolher arquivo
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) selectPhoto(file);
                                event.target.value = '';
                            }}
                            disabled={isSaving}
                            style={{ display: 'none' }}
                        />
                    </Button>
                </div>

                {error && <Alert severity="error">{error}</Alert>}

                <div className="edit-photo-actions">
                    <Button
                        fullWidth
                        variant="outlined"
                        onClick={onClose}
                        disabled={isSaving}
                        className="modal-button-cancel"
                    >
                        Cancelar
                    </Button>
                    <Button
                        fullWidth
                        variant="contained"
                        onClick={handleSave}
                        disabled={!selection || isSaving}
                        className="modal-button-save"
                    >
                        {isSaving ? 'Salvando...' : 'Salvar'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

export default EditProfilePhotoModal;
