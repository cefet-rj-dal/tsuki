import React, { useEffect } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
    AppBar,
    Box,
    Toolbar,
    IconButton,
    Typography,
    Menu,
    Container,
    Avatar,
    Button,
    Tooltip,
    MenuItem,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemText
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import useAuthStore from '../../zustand/auth/auth';
import { resolveAvatarUrl } from '../../utils/avatar';
import "./Navbar.css";
import { TutorialHelpButton } from '../tutorial/TutorialProvider';

const settings = ['Meu Perfil'];

function Navbar() {
    const [mobileOpen, setMobileOpen] = React.useState(false);
    const [anchorElUser, setAnchorElUser] = React.useState(null);
    const [imgTimestamp, setImgTimestamp] = React.useState(null);
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    useEffect(() => {
        if (user?.imgName) setImgTimestamp(Date.now());
    }, [user?.imgName]);

    const handleMenuOpen = (event) => setAnchorElUser(event.currentTarget);
    const handleMenuClose = () => setAnchorElUser(null);
    const handleLogout = () => { logout(); navigate('/'); };
    const handleMeuPerfil = () => navigate('/perfil');
    const handleMatchHistory = () => navigate('/match-history');
    const handleLogin = () => navigate('/signin');

    return (
        <AppBar position="static">
            <Container className="nav-container" maxWidth={false}>
                <Toolbar disableGutters sx={{ minHeight: { xs: 56, sm: 64 } }}>
                    <div className="nav-icon"></div>
                    <Typography
                        className="nav-title"
                        variant="h6"
                        noWrap
                        component={RouterLink}
                        to="/home"
                        sx={{ flexGrow: { xs: 1, md: 0 } }}
                    >
                        HANAFUDA
                    </Typography>

                    {/* Botões desktop - apenas se logado */}
                    <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' } }}>
                        {user && (
                            <Button
                                sx={{ my: 2, display: 'block' }}
                                className="nav-buttons"
                                onClick={handleMatchHistory}
                            >
                                Minhas Partidas
                            </Button>
                        )}
                    </Box>

                    {/* Lado direito */}
                    <Box data-tour="account-navigation" sx={{ display: 'flex', alignItems: 'center', ml: 'auto' }}>
                        <TutorialHelpButton />
                        {/* ======== USUÁRIO LOGADO ======== */}
                        {user ? (
                            <>
                                {/* Menu hambúrguer só em telas pequenas */}
                                <Box sx={{ display: { xs: 'flex', md: 'none' }, mr: 1 }}>
                                    <IconButton
                                        aria-label="open drawer"
                                        edge="start"
                                        onClick={() => setMobileOpen(true)}
                                        sx={{ color: 'var(--color-primary)' }}
                                    >
                                        <MenuIcon />
                                    </IconButton>
                                </Box>

                                {/* Avatar + menu */}
                                <Tooltip title={user.userName}>
                                    <IconButton onClick={handleMenuOpen} sx={{ p: 0 }}>
                                        <Avatar
                                            alt={user.userName}
                                            src={resolveAvatarUrl(user.imgName)}
                                            slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
                                        />
                                    </IconButton>
                                </Tooltip>

                                <Menu anchorEl={anchorElUser} open={Boolean(anchorElUser)} onClose={handleMenuClose}>
                                    {settings.map((setting) => (
                                        <MenuItem key={setting} onClick={handleMeuPerfil}>
                                            <Typography textAlign="center">{setting}</Typography>
                                        </MenuItem>
                                    ))}
                                </Menu>

                                {/* Logout só em telas médias/grandes */}
                                <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
                                    <IconButton sx={{ ml: 2 }} onClick={handleLogout}>
                                        <LogoutIcon className="nav-logout" />
                                    </IconButton>
                                </Box>
                            </>
                        ) : (
                            /* ======== NÃO LOGADO ======== */
                            <>
                                {/* Botão Entrar desktop */}
                                <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
                                    <Button
                                        variant="contained"
                                        className="lp-button-entrar"
                                        sx={{
                                            ml: 2,
                                            backgroundColor: 'var(--color-primary)',
                                            fontWeight: 600,
                                            textTransform: 'none',
                                            '&:hover': { backgroundColor: 'var(--color-primary-hover)' },
                                        }}
                                        onClick={handleLogin}
                                    >
                                        Entrar
                                    </Button>
                                </Box>

                                {/* Menu hambúrguer mobile (mostra opção "Entrar") */}
                                <Box sx={{ display: { xs: 'flex', md: 'none' }, mr: 1 }}>
                                    <IconButton
                                        aria-label="open drawer"
                                        edge="start"
                                        onClick={() => setMobileOpen(true)}
                                        sx={{ color: 'var(--color-primary)' }}
                                    >
                                        <MenuIcon />
                                    </IconButton>
                                </Box>
                            </>
                        )}
                    </Box>
                </Toolbar>
            </Container>

            {/* Drawer - aparece no mobile em ambos os casos */}
            <Drawer
                anchor="left"
                open={mobileOpen}
                onClose={() => setMobileOpen(false)}
                ModalProps={{ keepMounted: true }}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    '& .MuiDrawer-paper': { boxSizing: 'border-box', width: 220 },
                }}
            >
                <Box
                    sx={{ width: 220 }}
                    role="presentation"
                    onClick={() => setMobileOpen(false)}
                    onKeyDown={() => setMobileOpen(false)}
                >
                    <List>
                        {user ? (
                            <>
                                <ListItem disablePadding>
                                    <ListItemButton onClick={handleMatchHistory}>
                                        <ListItemText primary="Minhas Partidas" />
                                    </ListItemButton>
                                </ListItem>
                                <ListItem disablePadding>
                                    <ListItemButton onClick={handleMeuPerfil}>
                                        <ListItemText primary="Meu Perfil" />
                                    </ListItemButton>
                                </ListItem>
                                <ListItem disablePadding>
                                    <ListItemButton onClick={handleLogout}>
                                        <ListItemText primary="Sair" />
                                    </ListItemButton>
                                </ListItem>
                            </>
                        ) : (
                            <ListItem disablePadding>
                                <ListItemButton onClick={handleLogin}>
                                    <ListItemText primary="Entrar" />
                                </ListItemButton>
                            </ListItem>
                        )}
                    </List>
                </Box>
            </Drawer>
        </AppBar>
    );
}

export default Navbar;
