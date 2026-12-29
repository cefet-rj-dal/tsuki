const step = (title, text, target, extra = {}) => ({ title, text, target, ...extra });
const setup = [
    step('Seu próximo jogo começa aqui', 'No modo normal, você joga contra uma IA. As cartas são sempre embaralhadas aleatoriamente. Este guia apenas explica a tela: não inicia uma partida nem altera suas escolhas.', '[data-tour="new-game"]'),
    step('Escolha seu oponente', 'Use as setas ao lado do personagem para trocar de oponente. Cada personagem usa uma estratégia de IA. No modo pesquisa, você também pode consultar o nome e a descrição do algoritmo.', '[data-tour="opponents"]'),
    step('Conheça o modo pesquisa', 'Ative este botão para estudar as estratégias das IAs e acompanhar suas decisões. Para uma partida casual, basta deixar o modo pesquisa desligado.', '[data-tour="research"]'),
    step('Jogar ou observar', 'Na pesquisa, escolha Player vs IA para jogar ou IA vs IA para observar um duelo. No duelo, você escolhe os dois oponentes. As opções estão sendo exibidas só para esta explicação.', '[data-tour="research-modes"]', { previewResearch: true }),
    step('Balanceadas ou aleatórias', 'Somente na pesquisa você escolhe a distribuição. Balanceadas busca aproximar o potencial inicial das duas mãos; não garante empate. Totalmente aleatório embaralha sem esse ajuste.', '[data-tour="deal-options"]', { previewResearch: true }),
    step('Tudo pronto para começar', 'Depois de escolher seu oponente e o modo, pressione Continuar. Na primeira visita à mesa, outro guia explica a mão, as capturas e a compra de cartas.', '[data-tour="start-game"]'),
];

export function getTutorial(pathname) {
    if (pathname === '/home') return { id: 'home', steps: [
        ...setup,
        step('Acompanhe o ranking', 'O ranking compara a pontuação acumulada dos jogadores. Use a seta no cabeçalho para alternar entre pontos e total de vitórias.', '[data-tour="ranking"]'),
        step('Suas partidas e seu perfil', 'Minhas Partidas reúne o histórico e as estatísticas. Toque no avatar para acessar Meu Perfil. No celular, o menu também reúne esses atalhos.', '[data-tour="account-navigation"]'),
    ] };
    if (pathname === '/play') return { id: 'game', steps: [
        step('Conheça a mesa', 'Combine cartas da mesma família ou mês para capturá-las e formar combinações, chamadas yakus. No jogo normal você controla sua mão; em IA vs IA você apenas observa.'),
        step('Sua mão fica embaixo', 'Na sua vez, toque ou clique em uma carta da mão. As cartas compatíveis da mesa ficam destacadas. Com mouse, você também pode arrastar uma carta.', '[data-tour="player-hand"]'),
        step('Capture na mesa', 'Depois de selecionar sua carta, toque em uma carta destacada para capturar. Sem uma combinação, envie a carta para o espaço livre da mesa ou use Descartar na mesa.', '[data-tour="table"]'),
        step('Compre uma carta', 'Depois de jogar uma carta da mão, toque no monte quando ele estiver habilitado. Se a compra combinar com a mesa, escolha uma carta destacada; sem combinação, ela vai para a mesa.', '[data-tour="draw-pile"]'),
        step('Siga a indicação do turno', 'A dica informa quando selecionar, capturar, comprar ou aguardar a IA. Você pode ocultar e reabrir a dica. No modo pesquisa, use Continuar após revisar a jogada da IA.', '[data-tour="turn-guide"]'),
        step('Consulte pontos, capturas e yakus', 'No computador, passe o mouse nas categorias e nos combos do placar para ver as cartas. No celular, abra Pontuação e capturas e toque na categoria ou no combo para ver os detalhes.', '[data-tour="scores"]'),
        step('Continue aprendendo', 'Ao fim da partida, veja o resultado, volte ao início ou peça uma revanche. Você pode reabrir este guia pela interrogação no topo. Agora é sua vez de explorar!'),
    ] };
    if (pathname === '/match-history') return { id: 'history', steps: [
        step('Seu histórico de partidas', 'Aqui você consulta resultados e estatísticas das partidas registradas na sua conta. Se ainda não jogou, comece uma partida na página inicial.', '.match-history-title'),
        step('Encontre uma partida', 'Os filtros separam vitórias, derrotas e empates. Na lista, consulte o adversário, o placar e as informações da partida.', '.filter-buttons'),
    ] };
    if (pathname === '/perfil') return { id: 'profile', steps: [
        step('Este é o seu perfil', 'Confira seu nome, avatar e estatísticas. As opções disponíveis nesta página permitem atualizar seus dados de jogador.', '.profile-username'),
        step('Volte quando precisar', 'Use Minhas Partidas para consultar o histórico e o título HANAFUDA para voltar ao início. O ícone de interrogação reabre o tutorial da página.', '[data-tour="account-navigation"]'),
    ] };
    return null;
}
