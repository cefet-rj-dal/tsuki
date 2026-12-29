import React from 'react';
import './RankingCard.css';
import { Avatar } from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { resolveAvatarUrl } from '../../utils/avatar';

export default function RankingCard({ player, rank, highlight, variant, metricLabel = "pontos" }) {
    const getIcon = () => {
        if (rank === 1) return <EmojiEventsIcon className="gold" />;
        if (rank === 2) return <EmojiEventsIcon className="silver" />;
        if (rank === 3) return <EmojiEventsIcon className="bronze" />;
        return <span className="ranking-number">{rank}º</span>;
    };

    return (
        <div className={`ranking-card ${variant ? `ranking-${variant}` : ''} rank-${rank} ${highlight ? 'highlight' : ''}`}>
            <div className="ranking-icon">{getIcon()}</div>
            <Avatar
                className="ranking-avatar"
                alt={player.userName}
                src={resolveAvatarUrl(player.imgName)}
                slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
            />

            <div className="ranking-info">
                <div className="ranking-name">{player.userName}</div>
                <div className="ranking-score">{player.score} {metricLabel}</div>
            </div>
        </div>
    );
}
