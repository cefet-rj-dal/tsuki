import React, { useState, useEffect } from 'react';
import { IconButton, Button } from '@mui/material';
import ArrowBackIosIcon from '@mui/icons-material/ArrowBackIos';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { Bot, Eye, FlaskConical, Scale, Shuffle, Sparkles, UserRound } from 'lucide-react';
import './CreateNewGame.css';
import { useTutorial } from '../tutorial/TutorialProvider';

import chibi1 from '../../images/avatars/chibimaker1.png';
import chibi2 from '../../images/avatars/chibimaker2.png';
import chibi3 from '../../images/avatars/chibimaker3.png';
import chibi4 from '../../images/avatars/chibimaker4.png';
import chibi5 from '../../images/avatars/chibimaker5.png';
import chibi6 from '../../images/avatars/chibimaker6.png';
import chibi7 from '../../images/avatars/chibimaker7.png';
import chibi8 from '../../images/avatars/chibimaker8.png';
import chibi9 from '../../images/avatars/chibimaker9.png';
import chibi10 from '../../images/avatars/chibimaker10.png';

const opponents = [
    { id: 'algo1', name: 'Sakura', img: chibi1, rarity: 'common', difficulty: 'Iniciante', algorithmType: 'GREEDY_PLAYER' },
    { id: 'algo2', name: 'Kitsune', img: chibi2, rarity: 'rare', difficulty: 'Intermedi\u00e1rio', algorithmType: 'DEFENSIVE_GREEDY_PLAYER' },
    { id: 'algo3', name: 'Ninja', img: chibi3, rarity: 'rare', difficulty: 'Intermedi\u00e1rio', algorithmType: 'SHIKO_GREEDY_PLAYER' },
    { id: 'algo4', name: 'Samurai', img: chibi4, rarity: 'rare', difficulty: 'Intermedi\u00e1rio', algorithmType: 'NANATAN_GREEDY_PLAYER' },
    { id: 'algo5', name: 'Geisha', img: chibi5, rarity: 'epic', difficulty: 'Avan\u00e7ado', algorithmType: 'SHIKO_NANATAN_GREEDY_PLAYER' },
    { id: 'algo6', name: 'Ronin', img: chibi6, rarity: 'epic', difficulty: 'Avan\u00e7ado', algorithmType: 'ADAPTIVE_GREEDY_PLAYER' },
    { id: 'algo7', name: 'Shogun', img: chibi7, rarity: 'epic', difficulty: 'Avan\u00e7ado', algorithmType: 'EXPECTI_MINIMAX_PLAYER' },
    { id: 'algo8', name: 'Monk', img: chibi8, rarity: 'legendary', difficulty: 'Mestre', algorithmType: 'YAKU_EXPECTI_MINIMAX_PLAYER' },
    { id: 'algo9', name: 'Tengu', img: chibi9, rarity: 'legendary', difficulty: 'Mestre', algorithmType: 'MCTS_PLAYER' },
    { id: 'algo10', name: 'Dragon', img: chibi10, rarity: 'legendary', difficulty: 'Mestre', algorithmType: 'IS_MCTS_PLAYER' },
];

const algorithmDetails = {
    GREEDY_PLAYER: {
        label: 'Greedy',
        summary: 'Prioriza capturas e pontuacao imediata.',
    },
    DEFENSIVE_GREEDY_PLAYER: {
        label: 'Defensive Greedy',
        summary: 'Prioriza bloquear cartas e combos perigosos para o oponente.',
    },
    SHIKO_GREEDY_PLAYER: {
        label: 'Shiko Greedy',
        summary: 'Busca ativamente as quatro cartas de Shiko para vitoria especial.',
    },
    NANATAN_GREEDY_PLAYER: {
        label: 'Nanatan Greedy',
        summary: 'Foca em acumular sete faixas (tanzaku) para fechar Nanatan.',
    },
    SHIKO_NANATAN_GREEDY_PLAYER: {
        label: 'Shiko-Nanatan Greedy',
        summary: 'Combina prioridade de Shiko e Nanatan com pontuacao imediata.',
    },
    ADAPTIVE_GREEDY_PLAYER: {
        label: 'Adaptive Greedy',
        summary: 'Alterna entre ataque, combos e defesa conforme placar e fase do jogo.',
    },
    EXPECTI_MINIMAX_PLAYER: {
        label: 'Expectiminimax',
        summary: 'Avalia jogador, adversario e incerteza da compra.',
    },
    YAKU_EXPECTI_MINIMAX_PLAYER: {
        label: 'Yaku Expectiminimax',
        summary: 'Expectiminimax com heuristica de progresso de yakus e bloqueio.',
    },
    MCTS_PLAYER: {
        label: 'MCTS',
        summary: 'Simula cenarios de Monte Carlo para escolher a jogada mais promissora.',
    },
    IS_MCTS_PLAYER: {
        label: 'IS-MCTS',
        summary: 'MCTS com determinizacao de mao oculta do oponente e ordem do monte.',
    },
};

const FloatingParticle = ({ delay = 0 }) => (
    <div
        className="floating-particle"
        style={{
            animationDelay: `${delay}s`,
            left: `${Math.random() * 100}%`,
            animationDuration: `${3 + Math.random() * 2}s`
        }}
    >
        {'\u2728'}
    </div>
);

export default function CreateNewGame({ onContinue }) {
    const { currentStep } = useTutorial();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [secondIndex, setSecondIndex] = useState(2);
    const [isAnimating, setIsAnimating] = useState(false);
    const [researchMode, setResearchMode] = useState(false);
    const [duelMode, setDuelMode] = useState(false);
    const [balancedDeals, setBalancedDeals] = useState(true);
    const showResearchOptions = researchMode || Boolean(currentStep?.previewResearch);
    const [particles] = useState([]);
    const opponent = opponents[currentIndex];
    const secondOpponent = opponents[secondIndex];
    const opponentAlgorithm = algorithmDetails[opponent.algorithmType];
    const secondAlgorithm = algorithmDetails[secondOpponent.algorithmType];

    useEffect(() => {
        // reservado para uso futuro de part\u00edculas
    }, []);

    const handlePrev = () => {
        if (isAnimating) return;
        setIsAnimating(true);
        setCurrentIndex((prev) => (prev - 1 + opponents.length) % opponents.length);
        setTimeout(() => setIsAnimating(false), 300);
    };

    const handleNext = () => {
        if (isAnimating) return;
        setIsAnimating(true);
        setCurrentIndex((prev) => (prev + 1) % opponents.length);
        setTimeout(() => setIsAnimating(false), 300);
    };

    const handleSecondPrev = () => {
        setSecondIndex((prev) => (prev - 1 + opponents.length) % opponents.length);
    };

    const handleSecondNext = () => {
        setSecondIndex((prev) => (prev + 1) % opponents.length);
    };

    const toggleResearchMode = () => {
        setResearchMode((current) => {
            const next = !current;
            if (!next) {
                setDuelMode(false);
            }
            return next;
        });
    };

    const handleContinue = () => {
        if (onContinue) {
            onContinue({
                mode: duelMode ? 'AI_VS_AI' : 'PLAYER_VS_AI',
                researchMode,
                balancedDeals: researchMode ? balancedDeals : false,
                name: opponent.name,
                image: opponent.img,
                algorithmId: opponent.id,
                algorithmType: opponent.algorithmType,
                challenger: duelMode ? {
                    name: secondOpponent.name,
                    image: secondOpponent.img,
                    algorithmId: secondOpponent.id,
                    algorithmType: secondOpponent.algorithmType,
                } : null,
            });
        }
    };

    return (
        <div className="new-game-setup-container">
            <div className="particles-container">
                {particles.map((particle) => (
                    <FloatingParticle key={particle.id} delay={particle.delay} />
                ))}
            </div>

            <div className="setup-header" data-tour="new-game">
                <h1 className="setup-title">
                    <Sparkles className="title-icon" />
                    Criar novo jogo
                    <Sparkles className="title-icon title-icon-right" />
                </h1>
                <h3 className="setup-subtitle">
                    {duelMode ? 'Escolha as duas IAs do duelo' : 'Escolha seu oponente'}
                </h3>
            </div>

            <div className="research-mode-panel">
                <button
                    type="button"
                    className={`research-mode-toggle ${researchMode ? 'active' : ''}`}
                    data-tour="research"
                    onClick={toggleResearchMode}
                >
                    <FlaskConical size={17} />
                    <span>{researchMode ? 'Modo pesquisa ativo' : 'Modo pesquisa'}</span>
                </button>

                {showResearchOptions && (
                    <div data-tour="research-modes" className="research-mode-options" aria-label="Tipo de partida em modo pesquisa">
                        <button
                            type="button"
                            className={`research-option ${!duelMode ? 'active' : ''}`}
                            onClick={() => setDuelMode(false)}
                        >
                            <UserRound size={16} />
                            Player vs IA
                        </button>
                        <button
                            type="button"
                            className={`research-option ${duelMode ? 'active' : ''}`}
                            onClick={() => setDuelMode(true)}
                        >
                            <Bot size={16} />
                            IA vs IA
                        </button>
                    </div>
                )}

                {showResearchOptions && (
                    <div data-tour="deal-options" className="research-mode-options deal-mode-options" aria-label="Distribuicao das cartas">
                        <button
                            type="button"
                            className={`research-option ${balancedDeals ? 'active' : ''}`}
                            onClick={() => setBalancedDeals(true)}
                        >
                            <Scale size={16} />
                            Cartas balanceadas
                        </button>
                        <button
                            type="button"
                            className={`research-option ${!balancedDeals ? 'active' : ''}`}
                            onClick={() => setBalancedDeals(false)}
                        >
                            <Shuffle size={16} />
                            Totalmente aleatorio
                        </button>
                    </div>
                )}
            </div>

            <div className="opponent-selection">
                <IconButton
                    onClick={handlePrev}
                    className="nav-arrow-btn"
                    disabled={isAnimating}
                >
                    <ArrowBackIosIcon sx={{ color: '#FC5861', fontSize: 30 }} />
                </IconButton>

                <div className="opponent-showcase">
                    <div className={`opponent-container ${isAnimating ? 'animating' : ''}`}>
                        <div className="opponent-glow">
                            <img
                                src={opponent.img}
                                alt={opponent.name}
                                className="opponent-avatar"
                            />
                        </div>
                    </div>

                    <div className="opponent-details" data-tour="opponents">
                        <h3 className="opponent-name">{opponent.name}</h3>
                        {researchMode && (
                            <div className="algorithm-card">
                                <span className="algorithm-label">{opponentAlgorithm?.label || opponent.algorithmType}</span>
                                <p>{opponentAlgorithm?.summary}</p>
                                <small>{opponent.algorithmType}</small>
                            </div>
                        )}
                    </div>
                </div>

                <IconButton
                    onClick={handleNext}
                    className="nav-arrow-btn"
                    disabled={isAnimating}
                >
                    <ArrowForwardIosIcon sx={{ color: '#FC5861', fontSize: 30 }} />
                </IconButton>
            </div>

            {researchMode && duelMode && (
                <div className="ai-duel-panel">
                    <div className="duel-side compact-side">
                        <span className="duel-side-label">IA 1</span>
                        <img src={opponent.img} alt={opponent.name} />
                        <strong>{opponent.name}</strong>
                        <small>{opponentAlgorithm?.label}</small>
                    </div>

                    <div className="duel-versus">
                        <Eye size={18} />
                        <span>observador</span>
                    </div>

                    <div className="duel-side">
                        <span className="duel-side-label">IA 2</span>
                        <div className="second-opponent-controls">
                            <IconButton onClick={handleSecondPrev} className="mini-arrow-btn">
                                <ArrowBackIosIcon sx={{ color: '#FC5861', fontSize: 18 }} />
                            </IconButton>
                            <img src={secondOpponent.img} alt={secondOpponent.name} />
                            <IconButton onClick={handleSecondNext} className="mini-arrow-btn">
                                <ArrowForwardIosIcon sx={{ color: '#FC5861', fontSize: 18 }} />
                            </IconButton>
                        </div>
                        <strong>{secondOpponent.name}</strong>
                        <small>{secondAlgorithm?.label}</small>
                    </div>
                </div>
            )}

            <div className="position-indicators">
                {opponents.map((_, index) => (
                    <div
                        key={index}
                        className={`indicator ${index === currentIndex ? 'active' : ''}`}
                        onClick={() => {
                            if (!isAnimating && index !== currentIndex) {
                                setIsAnimating(true);
                                setCurrentIndex(index);
                                setTimeout(() => setIsAnimating(false), 300);
                            }
                        }}
                    />
                ))}
            </div>

            <Button
                className="continue-game-btn"
                data-tour="start-game"
                variant="contained"
                onClick={handleContinue}
                disabled={isAnimating}
            >
                <span>{duelMode ? 'Preparar duelo IA vs IA' : 'Continuar'}</span>
                <div className="btn-shine"></div>
            </Button>
        </div>
    );
}
