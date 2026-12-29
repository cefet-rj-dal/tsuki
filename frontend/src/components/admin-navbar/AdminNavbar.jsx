import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AppBar,
    Box,
    Toolbar,
    Typography,
    IconButton,
    Container,
    Button
} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import useAuthStore from '../../zustand/auth/auth';
import './AdminNavbar.css';

export default function AdminNavbar() {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <AppBar position="static">
            <Container className="admin-nav-container" maxWidth={false}>
                <Toolbar disableGutters sx={{ minHeight: { xs: 56, sm: 64 } }}>
                    <div className="admin-nav-icon"></div>
                    <Typography
                        className="admin-nav-title"
                        variant="h6"
                        noWrap
                        component="div"
                        sx={{ flexGrow: 1 }}
                    >
                        HANAFUDA<span className="admin-nav-label"> ADMIN</span>
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', ml: 'auto' }}>
                        {user?.role === 'ADMIN_PLAYER' && <Button className="area-switch-button" startIcon={<ArrowBackRoundedIcon />}
                            onClick={() => navigate('/home')} sx={{ flexShrink: 0 }}>
                            Jogar
                        </Button>}
                        <IconButton sx={{ ml: 2 }} onClick={handleLogout} aria-label="logout">
                            <LogoutIcon className="admin-nav-logout" />
                        </IconButton>
                    </Box>
                </Toolbar>
            </Container>
        </AppBar>
    );
}
