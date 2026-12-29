# Implementacao dos Algoritmos de IA

## Visao Geral

A IA joga com informacao parcial. Ela recebe apenas:

- Cartas da propria mao.
- Cartas da mesa.
- Cartas ja capturadas pelo proprio lado.
- Fase do turno, modo de jogo e tamanho do monte.

Ela nao recebe a mao do adversario nem a ordem real do monte. Isso mantem a busca coerente com Hanafuda, que e um jogo de informacao imperfeita.

O fluxo geral e:

1. Gerar jogadas legais.
2. Avaliar o valor imediato de cada jogada.
3. Simular consequencias futuras de acordo com o algoritmo escolhido.
4. Retornar uma `AiMoveDecision` com jogada, motivo e `trace`.

## Base Compartilhada

Os algoritmos usam a mesma camada de heuristica central, concentrada em `AiMovePlanner` e `AiRuleEvaluator`.

Sinais principais:

- Valor da carta capturada.
- Capturas que aproximam ou completam yaku.
- Progresso para yaku obrigatorio.
- Sinergia entre cartas da mesma lua/mes.
- Risco de descartar cartas valiosas.
- Pressao da mesa.
- Potencial futuro de captura.

Em termos praticos:

- Capturar costuma valer mais do que descartar.
- Capturar cartas com valor alto ou com tags especiais pesa ainda mais.
- Descartes de cartas raras ou uteis para yaku recebem penalidade.

## Random

Arquivo: `RandomAiAlgorithm.java`

### Ideia

Escolhe uma jogada legal de forma uniforme, sem usar heuristica.

### Quando usar

- Baseline de comparacao.
- Teste de distribuicao.
- Cenarios onde queremos um oponente previsivel apenas na sorte.

### Pseudocodigo

```text
legal_moves = gerar_jogadas_legais()
se legal_moves estiver vazio:
    retornar sem movimento

indice = numero_aleatorio_entre_0_e_tamanho - 1
escolher legal_moves[indice]
retornar jogada
```

### Leitura do trace

O trace mostra:

- Quantas jogadas legais existiam.
- Quais candidatas foram exibidas.
- Qual foi sorteada.

## Greedy

Arquivo: `GreedyAiAlgorithm.java`

### Ideia

Escolhe a jogada com maior prioridade heuristica imediata. Ele quer o melhor ganho visivel agora, sem olhar profundamente para as respostas futuras.

### O que ele prioriza

- Capturas com valor alto.
- Capturas que ajudam yaku.
- Jogadas com melhor sinergia de mes.
- Menor perda ao descartar.

### Pseudocodigo

```text
legal_moves = gerar_jogadas_legais()
se legal_moves estiver vazio:
    retornar sem movimento

melhor = null
melhor_pontuacao = -infinito

para cada jogada em legal_moves:
    pontuacao = prioridade_heuristica(jogada)
    se pontuacao > melhor_pontuacao:
        melhor_pontuacao = pontuacao
        melhor = jogada

retornar melhor
```

### Forca

- Muito rapido.
- Facil de entender.
- Bom para explicar a diferenca entre "ver o agora" e "pensar a frente".

### Limite

- Pode ignorar uma jogada que pareca fraca agora, mas abra uma sequencia melhor depois.

## ExpectiMinimax

Arquivo: `ExpectiMinimaxAiAlgorithm.java`

### Ideia

Faz busca em profundidade limitada e combina:

- Melhor jogada imediata.
- Valor esperado das continuacoes.
- Peso para ramos mais promissores.

Ele nao tenta resolver o jogo inteiro. Em vez disso, procura a melhor decisao local considerando incerteza.

### Pseudocodigo

```text
legal_moves = gerar_jogadas_legais()
se legal_moves estiver vazio:
    retornar sem movimento

melhor = null
melhor_score = -infinito

para cada jogada em ordenar_por_prioridade(legal_moves):
    score = avaliar(jogada, profundidade - 1)
    se score > melhor_score:
        melhor_score = score
        melhor = jogada

retornar melhor

func avaliar(estado, profundidade):
    aplicar jogada
    score_imediato = pontuacao_da_jogada

    se profundidade terminou:
        retornar score_imediato + avaliar_posicao(estado_resultante)

    filhos = gerar_continuacoes_legais()
    score_esperado = media_ponderada(
        para cada filho:
            avaliar(filho, profundidade - 1)
    )
    retornar score_imediato + score_esperado
```

### O que ele tenta capturar

- Jogadas que parecem medianas agora, mas criam um estado melhor nas proximas respostas.
- Decisoes em que o valor esperado compensa perder um ganho imediato pequeno.

### Limite

- Continua dependendo de aproximacao heuristica.
- Nao sabe a mao real do adversario.

## MCTS

Arquivo: `MctsAiAlgorithm.java`

### Ideia

Usa Monte Carlo Tree Search para explorar varias sequencias possiveis e concentrar simulacoes nos ramos mais promissores.

Ele e o algoritmo mais "equilibrado" porque junta:

- exploracao de novos ramos;
- exploracao de ramos ja promissores;
- rollouts com ruido controlado;
- priors heuristicas para evitar ficar perdido no inicio.

### Fluxo

```text
legal_moves = gerar_jogadas_legais()
se legal_moves estiver vazio:
    retornar sem movimento

raiz = criar_nos_raiz_para_cada_jogada

repetir N vezes:
    no = selecionar_por_UCB(raiz)
    recompensa = simular_rollout(no)
    retropropagar_recompensa(no, recompensa)

escolher o no com maior recompensa media
retornar jogada correspondente
```

### Pseudocodigo simplificado

```text
func selecionar_por_UCB(no):
    enquanto no estiver totalmente expandido e tiver filhos:
        no = melhor_filho_por_UCB(no)
    se ainda houver jogadas nao expandidas:
        no = expandir_um_filho(no)
    retornar no

func simular_rollout(estado):
    enquanto nao terminou e profundidade < limite:
        jogada = escolher_entre_melhor_e_aleatoria_com_epsilom()
        estado = aplicar(jogada)
    retornar avaliacao_final(estado)
```

### O que ele melhora

- Nao fica preso apenas na pontuacao imediata.
- Explora alternativas quando o ramo principal parece fraco.
- Consegue balancear captura agora versus posicao futura.

### Limite

- Custa mais que Greedy e Random.
- Ainda usa uma politica aproximada para o adversario.

## Como a heuristica pensa

O avaliador tenta responder quatro perguntas:

1. Essa jogada captura algo relevante?
2. Ela aproxima algum yaku?
3. Ela deixa a mao mais flexivel para a proxima volta?
4. Ela descarta uma carta valiosa sem necessidade?

### Pseudocodigo da avaliacao

```text
func avaliar_jogada(carta_jogada, carta_capturada, mao, mesa, capturadas):
    score = 0

    se houver captura:
        score += valor_da_captura
        score += bonus_por_yaku
        score += bonus_por_progressao
    senao:
        score -= risco_de_descartar

    score += bonus_de_familia
    score += bonus_de_sinergia
    score += bonus_de_oportunidade_futura
    score -= pressao_da_mesa

    retornar score
```

## Integracao com o frontend

No jogo, o frontend mostra:

- carta jogada pela IA;
- carta comprada;
- resultado da compra, seja captura ou envio para a mesa;
- painel de pesquisa com trace quando o modo de analise estiver ativo.

Isso ajuda a deixar o raciocinio da IA legivel sem expor a mao real do adversario.

## Limites Conhecidos

- Nao existe modelagem perfeita da mao adversaria.
- O monte continua oculto por regra.
- O valor da jogada ainda depende de pesos heuristicas.

## Proximas Evolucoes Possiveis

- Amostragem probabilistica do monte desconhecido.
- Politica adversaria aproximada para respostas mais realistas.
- MCTS com varias amostras de mundo possivel.
- Aprimoramento dos pesos com torneios automaticos IA vs IA.
- Registro persistido de explicacoes de jogada para auditoria.
