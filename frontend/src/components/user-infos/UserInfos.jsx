import React, { useEffect, useState } from "react";
import { Avatar, Button, IconButton, Link, Tooltip } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import useScoreStore from "../../zustand/score/score";
import useAuthStore from "../../zustand/auth/auth";
import EditProfilePhotoModal from "../modal/editProfilePhotoModal/EditProfilePhotoModal";
import EditUsernameModal from "../modal/editUsernameModal/EditUsernameModal";
import EditPasswordModal from "../modal/editPasswordModal/EditPasswordModal";
import "./UserInfos.css";
import { useNotification } from "../../utils/NotificationContext";
import useUserStore from "../../zustand/user/user";
import { useMatchStore } from "../../zustand/match/match";
import { resolveAvatarUrl } from "../../utils/avatar";

export default function UserInfos() {
    const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
    const [isUsernameModalOpen, setIsUsernameModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const { showNotification } = useNotification();
    const { user: authUser, checkAuth, updateUser, changePassword } = useAuthStore();
    const { updateUserImage } = useUserStore();
    const { fetchRanking, scores, loading, error } = useScoreStore();
    const { matches, fetchMatches } = useMatchStore();

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    useEffect(() => {
        if (authUser?.userName) {
            fetchRanking();
            fetchMatches("won");
        }
    }, [authUser, fetchRanking, fetchMatches]);

    if (!authUser || !authUser.userName) {
        return <div>Carregando informações do usuário...</div>;
    }
    if (loading) {
        return <div>Carregando ranking e pontuação...</div>;
    }
    if (error) {
        return <div>Erro ao carregar ranking: {error}</div>;
    }

    const sortedPlayers = [...scores].sort((a, b) => b.score - a.score);
    const currentPlayer = sortedPlayers.find((p) => p.userName === authUser.userName);
    const currentPlayerRank = sortedPlayers.findIndex((p) => p.userName === authUser.userName) + 1;
    const currentScore = currentPlayer?.score || 0;
    const numVictories = matches.length;

    const getLevelInfo = (score) => {
        const levelTable = [
            { minScore: 0, label: "Novato" },
            { minScore: 250, label: "Iniciante" },
            { minScore: 600, label: "Aprendiz" },
            { minScore: 1100, label: "Intermediário" },
            { minScore: 1800, label: "Avançado" },
            { minScore: 2800, label: "Veterano" },
            { minScore: 4200, label: "Mestre" },
            { minScore: 6000, label: "Lenda" },
        ];

        const currentLevel = levelTable.reduce((best, entry, index) => (
            score >= entry.minScore ? { ...entry, number: index + 1 } : best
        ), { ...levelTable[0], number: 1 });

        const nextLevel = levelTable[currentLevel.number] || null;
        const pointsToNext = nextLevel ? Math.max(0, nextLevel.minScore - score) : null;

        return {
            number: currentLevel.number,
            label: currentLevel.label,
            nextLevelName: nextLevel?.label || null,
            pointsToNext,
        };
    };

    const levelInfo = getLevelInfo(currentScore);

    const handlePhotoSave = async (file) => {
        await updateUserImage(file);
        showNotification("Foto de perfil atualizada!", "success");
    };

    const handleUsernameSave = async (newUsername) => {
        try {
            await updateUser({
                userName: newUsername,
                email: authUser.email,
                imgName: authUser.imgName,
                password: "",
            });
            showNotification("Nome de usuário atualizado!", "success");
        } catch (saveError) {
            showNotification("Erro ao atualizar o nome de usuário.", "error");
        }
    };

    const handlePasswordSave = async (currentPassword, newPassword) => {
        try {
            setIsChangingPassword(true);
            await changePassword(currentPassword, newPassword);
            showNotification("Senha alterada com sucesso!", "success");
        } catch (saveError) {
            showNotification(saveError.message || "Erro ao alterar senha.", "error");
            throw saveError;
        } finally {
            setIsChangingPassword(false);
        }
    };

    return (
        <div className="profile-container">
            <div className="profile-header">
                <Avatar src={resolveAvatarUrl(authUser.imgName)} slotProps={{ img: { referrerPolicy: 'no-referrer' } }} className="profile-avatar-large" />
                <Tooltip title="Editar foto de perfil">
                    <IconButton className="profile-edit-avatar-btn" onClick={() => setIsPhotoModalOpen(true)}>
                        <EditIcon />
                    </IconButton>
                </Tooltip>
            </div>

            <div className="profile-name-edit">
                <p className="profile-username">
                    <strong>{authUser.userName}</strong>
                </p>
                <Tooltip title="Editar nome de usuário">
                    <IconButton size="small" className="profile-edit-icon" onClick={() => setIsUsernameModalOpen(true)}>
                        <EditIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </div>

            <div className="profile-stats-grid">
                <div className="profile-stat-card profile-score-card">
                    <div className="profile-stat-icon">⭐</div>
                    <div className="profile-stat-info">
                        <h3>Pontuação</h3>
                        <p className="profile-stat-value">{currentScore}</p>
                    </div>
                </div>
                <div className="profile-stat-card profile-ranking-card">
                    <div className="profile-stat-icon">🏅</div>
                    <div className="profile-stat-info">
                        <h3>Ranking</h3>
                        <p className="profile-stat-value">{currentPlayerRank || "--"}º</p>
                    </div>
                </div>
                <div className="profile-stat-card profile-level-card">
                    <div className="profile-stat-icon">🎯</div>
                    <div className="profile-stat-info">
                        <h3>Nível</h3>
                        <p className="profile-stat-value profile-level-value">
                            Nível {levelInfo.number}
                        </p>
                        <span className="profile-level-label">
                            {levelInfo.label}
                            {levelInfo.pointsToNext != null ? ` · faltam ${levelInfo.pointsToNext} para ${levelInfo.nextLevelName}` : ""}
                        </span>
                    </div>
                </div>
                <div className="profile-stat-card profile-victories-card">
                    <div className="profile-stat-icon">🏆</div>
                    <div className="profile-stat-info">
                        <h3>Vitórias</h3>
                        <p className="profile-stat-value">{numVictories}</p>
                    </div>
                </div>
            </div>

            <div className="profile-footer">
                {authUser?.authProvider === "LOCAL" && (
                    <div className="profile-security-row">
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<LockOutlinedIcon fontSize="inherit" />}
                            className="profile-password-link"
                            onClick={() => setIsPasswordModalOpen(true)}
                        >
                            Alterar senha
                        </Button>
                    </div>
                )}

                <div className="profile-credit">
                    Feito com ❤️ por{" "}
                    <Link href="https://www.linkedin.com/in/anacarolinasa" target="_blank" className="lp-link">
                        Ana Carolina
                    </Link>
                    {" | "}
                    <Link href="https://eic.cefet-rj.br/~dal/" target="_blank" className="lp-link">
                        DAL
                    </Link>
                </div>
            </div>

            {isPhotoModalOpen && (
                <EditProfilePhotoModal
                    isOpen={isPhotoModalOpen}
                    onClose={() => setIsPhotoModalOpen(false)}
                    currentPhoto={authUser.imgName}
                    onSave={handlePhotoSave}
                />
            )}

            <EditUsernameModal
                isOpen={isUsernameModalOpen}
                onClose={() => setIsUsernameModalOpen(false)}
                currentUsername={authUser.userName}
                onSave={handleUsernameSave}
            />

            <EditPasswordModal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                onSave={handlePasswordSave}
                loading={isChangingPassword}
            />
        </div>
    );
}



