import React, { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Tab, Tabs } from "@mui/material";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import { cardCatalog } from "../../game/utils/gameData";
import { cardCategory, cardValue, computeRoppyakkenScore, FAMILY_NAMES, YAKU_GUIDE } from "../../game/utils/scoring";
import "./GameGuide.css";

const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const categories = { hikari: "Hikari / 50 pts", tane: "Tane (10 pts)", tanzaku: "Tanzaku (10 pts)", kasu: "Kasu (0 pts)" };

function GuideCard({ card }) {
    const category = cardCategory(card);
    const label = `${months[card.month - 1]} · ${FAMILY_NAMES[card.month]} · ${categories[category]} · ${cardValue(card)} pontos`;
    return <figure className="guide-card"><img src={card.image} alt={label} /><figcaption>{categories[category].split(' (')[0]}<br /><strong>{cardValue(card)} pts</strong></figcaption></figure>;
}

export default function GameGuide() {
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState(0);
    const [family, setFamily] = useState('all');
    const [category, setCategory] = useState('all');
    const visibleCards = cardCatalog.filter(card => (family === 'all' || card.month === Number(family)) && (category === 'all' || cardCategory(card) === category));
    const ribbons = cardCatalog.filter(card => card.type === "tanzaku");
    const nanatanPoints = computeRoppyakkenScore(ribbons.slice(0, 7)).yakuDetails.find(yaku => yaku.name === "Nanatan").points;
    return <>
        <Button className="game-guide-trigger" variant="contained" startIcon={<MenuBookOutlinedIcon />} onClick={() => setOpen(true)} aria-haspopup="dialog">Colinha do jogo</Button>
        <Dialog className="game-guide-dialog" open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md" aria-labelledby="guide-title">
            <DialogTitle id="guide-title">Colinha do jogo</DialogTitle>
            <Tabs value={tab} onChange={(_, value) => setTab(value)} aria-label="Conteúdo da colinha" variant="fullWidth">
                <Tab label="Cartas e famílias" id="guide-tab-0" aria-controls="guide-panel-0" />
                <Tab label="Combos (yakus)" id="guide-tab-1" aria-controls="guide-panel-1" />
            </Tabs>
            {tab === 0 && <div className="guide-filters">
                <label>Família<select value={family} onChange={event => setFamily(event.target.value)}>
                    <option value="all">Todas as famílias</option>
                    {months.map((month, index) => <option value={index + 1} key={month}>{month} · {FAMILY_NAMES[index + 1]}</option>)}
                </select></label>
                <label>Categoria<select value={category} onChange={event => setCategory(event.target.value)}>
                    <option value="all">Todas as categorias</option>
                    {Object.entries(categories).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                </select></label>
                <span className="guide-count" role="status">{visibleCards.length} de 48 cartas</span>
                {(family !== 'all' || category !== 'all') && <Button onClick={() => { setFamily('all'); setCategory('all'); }}>Limpar filtros</Button>}
            </div>}
            <DialogContent dividers className="game-guide-content">
                {tab === 0 ? <div role="tabpanel" id="guide-panel-0" aria-labelledby="guide-tab-0">
                    <p>Regras inspiradas na variante nipo-brasileira do <strong>Roppyakken (六百間)</strong>. Combine cartas da mesma família para capturá-las. O Bicho-Papão (Novembro · 50 pts) pode capturar qualquer carta com valor (10 ou 50 pts) da mesa; se estiver na mesa, só pode ser pego da mão por carta de Novembro, ou do monte por qualquer carta de valor.</p>
                    <div className="guide-section-grid">{months.map((month, index) => visibleCards.some(card => card.month === index + 1) && <section className="guide-section" key={month}>
                        <h3>{month} · {FAMILY_NAMES[index + 1]}</h3>
                        <div className="guide-cards">{visibleCards.filter(card => card.month === index + 1).map(card => <GuideCard key={card.id} card={card} />)}</div>
                    </section>)}</div>
                    {!visibleCards.length && <p className="guide-empty">Esta família não tem cartas dessa categoria. Escolha outra categoria ou limpe os filtros.</p>}
                </div> : <div role="tabpanel" id="guide-panel-1" aria-labelledby="guide-tab-1">
                    <p>Os pontos dos combos são somados aos pontos das cartas. Uma mesma carta pode participar de mais de um combo.</p>
                    <div className="guide-section-grid guide-yaku-grid"><section className="guide-section"><h3>Família completa · 50 pts</h3><p>Capture as 4 cartas de uma das 7 famílias pontuáveis: Matsu (Jan), Ume (Fev), Sakura (Mar), Fuji (Abr), Susuki (Ago), Momiji (Out) ou Kiri (Dez). Para Yanagi (Nov), o bônus é de 200 pontos e se chama Nizoro Yanagi. Maio, Junho, Julho e Setembro não concedem bônus de família.</p></section>
                    <section className="guide-section"><h3>Nanatan · {nanatanPoints} pts</h3><p>Capture pelo menos sete cartas da categoria Tanzaku (faixas). Encerra a partida automaticamente.</p><div className="guide-cards">{ribbons.map(card => <GuideCard key={card.id} card={card} />)}</div></section>
                    {YAKU_GUIDE.map(({ name, cardIds }) => {
                        const cards = cardIds.map(id => cardCatalog.find(card => card.id === id));
                        const points = computeRoppyakkenScore(cards).yakuDetails.find(yaku => yaku.name === name).points;
                        return <section className="guide-section" key={name}><h3>{name} · {points} pts</h3>{name === "Shiko" && <p>Encerra a partida automaticamente.</p>}<div className="guide-cards">{cards.map(card => <GuideCard key={card.id} card={card} />)}</div></section>;
                    })}</div>
                </div>}
            </DialogContent>
            <DialogActions><Button onClick={() => setOpen(false)}>Fechar</Button></DialogActions>
        </Dialog>
    </>;
}
