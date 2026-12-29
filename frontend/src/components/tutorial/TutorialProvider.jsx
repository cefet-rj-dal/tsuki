import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Button, Checkbox, FormControlLabel, IconButton, Modal, Tooltip } from '@mui/material';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { getTutorial } from './tutorialSteps';
import './Tutorial.css';

const TutorialContext = createContext({ openTutorial: () => {}, currentStep: null, available: false });
const memory = new Map();
const preferenceKey = identity => `tsuki:tutorial:v1:${identity}`;
function readPreferences(key) {
    try { return JSON.parse(localStorage.getItem(key)) || memory.get(key) || {}; }
    catch { return memory.get(key) || {}; }
}
function savePreferences(key, value) {
    memory.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing: keep the choice for this session. */ }
}
export const useTutorial = () => useContext(TutorialContext);

export function TutorialHelpButton() {
    const { openTutorial, available } = useTutorial();
    return available ? <Tooltip title="Tutorial desta página">
        <IconButton aria-label="Abrir tutorial desta página" onClick={openTutorial}
            sx={{ color: 'var(--color-primary)', flexShrink: 0, width: 36, height: 36 }}>
            <HelpOutlineIcon fontSize="small" />
        </IconButton>
    </Tooltip> : null;
}

export default function TutorialProvider({ children, user, ready = true, pathname }) {
    const identity = user?.userId || user?.email || user?.userName || 'guest';
    const key = preferenceKey(identity);
    const enabled = ready && Boolean(user) && user.role !== 'ADMIN';
    const tutorial = enabled ? getTutorial(pathname) : null;
    const [active, setActive] = useState(null);
    const [index, setIndex] = useState(0);
    const [never, setNever] = useState(false);
    const sessionSeen = useRef(new Set());
    const currentStep = enabled && active?.pathname === pathname && active?.key === key ? active.steps[index] : null;

    const openTutorial = useCallback(() => {
        const guide = getTutorial(pathname);
        if (!enabled || !guide) return;
        setIndex(0);
        setNever(Boolean(readPreferences(key).disabled));
        setActive({ ...guide, pathname, key });
    }, [key, pathname, enabled]);

    useEffect(() => {
        setActive(null);
        const guide = getTutorial(pathname);
        if (!enabled || !guide) return;
        const preferences = readPreferences(key);
        const seenKey = `${key}:${guide.id}`;
        let skipped = sessionSeen.current.has(seenKey);
        try { skipped = skipped || sessionStorage.getItem(seenKey) === 'seen'; } catch { /* Session memory still works. */ }
        if (preferences.disabled || preferences.completed?.includes(guide.id) || skipped) return;
        const timer = setTimeout(openTutorial, 450);
        return () => clearTimeout(timer);
    }, [key, pathname, enabled, openTutorial]);

    const close = (completed = false) => {
        if (!active) return;
        const preferences = readPreferences(active.key);
        const completedTours = new Set(preferences.completed || []);
        if (completed) completedTours.add(active.id);
        savePreferences(active.key, { disabled: never, completed: [...completedTours] });
        const seenKey = `${active.key}:${active.id}`;
        sessionSeen.current.add(seenKey);
        try { sessionStorage.setItem(seenKey, 'seen'); } catch { /* Session memory still works. */ }
        setActive(null);
    };

    return <TutorialContext.Provider value={{ openTutorial, currentStep, available: Boolean(tutorial) }}>
        {children}
        {currentStep && <TutorialOverlay step={currentStep} index={index} total={active.steps.length}
            never={never} setNever={setNever} onSkip={() => close(false)}
            onBack={() => setIndex(value => value - 1)}
            onNext={() => index === active.steps.length - 1 ? close(true) : setIndex(value => value + 1)} />}
    </TutorialContext.Provider>;
}

function TutorialOverlay({ step, index, total, never, setNever, onSkip, onBack, onNext }) {
    const [rect, setRect] = useState(null);
    const heading = useRef(null);
    const panel = useRef(null);
    useEffect(() => {
        const originalScroll = { x: window.scrollX, y: window.scrollY };
        document.body.classList.add('tutorial-is-open');
        return () => {
            document.body.classList.remove('tutorial-is-open');
            window.scrollTo(originalScroll.x, originalScroll.y);
        };
    }, []);
    useEffect(() => {
        setRect(null);
        let observer;
        let target;
        const measure = () => {
            if (!target) return;
            const bounds = target.getBoundingClientRect();
            const above = bounds.top - 24;
            const below = window.innerHeight - bounds.bottom - 24;
            const right = window.innerWidth - bounds.right - 24;
            const left = bounds.left - 24;
            const paragraph = panel.current?.querySelector('p');
            const neededHeight = (panel.current?.scrollHeight || 300) + Math.max(0, (paragraph?.scrollHeight || 0) - (paragraph?.clientHeight || 0)) + 2;
            const fitsVertically = Math.max(above, below) >= neededHeight;
            const aside = !fitsVertically && Math.max(right, left) >= 220 ? (right >= left ? 'right' : 'left') : null;
            setRect(bounds.width && bounds.height ? {
                top: Math.max(6, bounds.top - 5), left: Math.max(6, bounds.left - 5),
                width: Math.min(bounds.width + 10, window.innerWidth - Math.max(6, bounds.left - 5) - 6),
                height: Math.max(0, Math.min(bounds.height + 10, window.innerHeight - Math.max(6, bounds.top - 5) - 6)),
                bottomHalf: above > below,
                centered: !fitsVertically && !aside,
                aside,
                panelWidth: aside ? Math.min(410, aside === 'right' ? right : left) : undefined,
                panelHeight: fitsVertically ? Math.max(above, below) : window.innerHeight - 24,
            } : null);
        };
        const timer = setTimeout(() => {
            target = step.target ? [...document.querySelectorAll(step.target)].find(element => {
                const bounds = element.getBoundingClientRect();
                return bounds.width > 0 && bounds.height > 0;
            }) : null;
            if (target && !document.body.classList.contains('game-scroll-lock')) {
                target.scrollIntoView({ block: 'start', behavior: 'instant' });
                window.scrollBy(0, -16);
            }
            measure();
            heading.current?.focus({ preventScroll: true });
            if (target && typeof ResizeObserver !== 'undefined') {
                observer = new ResizeObserver(measure);
                observer.observe(target);
            }
        }, 50);
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', measure, true);
        return () => {
            clearTimeout(timer);
            observer?.disconnect();
            window.removeEventListener('resize', measure);
            window.removeEventListener('scroll', measure, true);
        };
    }, [step]);

    return <Modal open onClose={onSkip} hideBackdrop aria-labelledby="tutorial-title" aria-describedby="tutorial-description">
        <div className="tutorial-layer">
            {rect ? <div aria-hidden="true" className="tutorial-spotlight" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} />
                : <div aria-hidden="true" className="tutorial-shade" />}
            <section ref={panel} role="dialog" aria-modal="true" aria-labelledby="tutorial-title" aria-describedby="tutorial-description"
                style={rect ? { maxHeight: rect.panelHeight, width: rect.panelWidth } : undefined}
                className={`tutorial-dialog ${!rect || rect.centered ? 'tutorial-centered' : rect.aside ? `tutorial-aside-${rect.aside}` : rect.bottomHalf ? 'tutorial-at-top' : 'tutorial-at-bottom'}`}>
                <div className="tutorial-progress" aria-live="polite">GUIA TSUKI · {index + 1} de {total}</div>
                <h2 id="tutorial-title" ref={heading} tabIndex={-1}>{step.title}</h2>
                <p id="tutorial-description">{step.text}</p>
                <FormControlLabel className="tutorial-never" control={<Checkbox size="small" checked={never} onChange={event => setNever(event.target.checked)} />}
                    label="Não mostrar novamente" />
                {(index === 0 || index === total - 1) && <small className="tutorial-storage-note">Preferência salva neste navegador. Você pode reabrir pela ajuda.</small>}
                <div className="tutorial-actions">
                    <Button onClick={onSkip} className="tutorial-skip">Pular por agora</Button>
                    <Button onClick={onBack} disabled={index === 0}>Voltar</Button>
                    <Button variant="contained" onClick={onNext}>{index === total - 1 ? 'Concluir' : 'Próximo'}</Button>
                </div>
            </section>
        </div>
    </Modal>;
}
