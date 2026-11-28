# Corrente Cinética — Arena de Física & Neon

Um jogo **roguelite de arena baseado em física** desenvolvido em HTML5 Canvas, CSS3 e JavaScript puro (sem dependências ou etapa de build), com síntese de áudio procedural via Web Audio API.

Você pilota uma nave ligada a uma esfera de plasma por uma corrente elástica: gere impulso orbital, estale a esfera na direção dos inimigos e aproveite a velocidade do impacto para causar acertos críticos.

---

## Como Jogar

### Controles
- **`W` `A` `S` `D` ou Setas**: Mover a nave e gerar impulso orbital na corrente.
- **`Clique Esquerdo` (ou `Shift` / `J`)**: **Estalo Magnético** — arremessa a(s) esfera(s) na direção do cursor.
- **`Espaço`**: **Dash Cinético** — esquiva rápida na direção do movimento (ou cursor) com invulnerabilidade temporária.
- **`E` ou `Clique Direito`**: **Vórtice** — quando a barra estiver em 100%, cria um campo gravitacional que puxa inimigos, acelera as esferas em órbita e explode ao final.
- **`1`, `2`, `3`**: Selecionar rapidamente uma das cartas de melhoria ao concluir uma onda.
- **`P` ou `Esc`**: Pausar / Continuar.
- **`M`**: Silenciar / Ativar áudio.
- **`Enter`**: Iniciar ou reiniciar a partida nas telas de início e fim de jogo.

---

## Mecânicas Principais

- **Dano Baseado em Velocidade**: Quanto maior a velocidade da esfera no impacto, maior o dano. Velocidades altas ou disparos sob efeito do Estalo causam **acertos críticos** com *hit-stop* e tremor de tela.
- **Deflexão e Ricochete**: As esferas ricocheteiam nas bordas da arena e destroem projéteis inimigos ao colidir com eles.
- **Combo & Recorde**: Acertos consecutivos aumentam o multiplicador de pontuação (até `x5.0`), e o recorde é salvo localmente no navegador (`localStorage`).
- **Ondas e Chefes**: A cada 3 ondas surge um chefe (**Colosso do Núcleo**, **Hidra Orbital** ou **Singularidade Ômega**) com barra de vida própria e ataques em fases.
- **Inimigos Variados**: Perseguidores, investidores telegrafados (*dashers*), atiradores de longa distância (*snipers*), divisores (*splitters* que geram minis) e tanques resistentes a dano não-crítico.

### Melhorias Disponíveis
Ao completar cada onda, escolha entre até 3 cartas aleatórias:
- **Esfera Gêmea**: Adiciona outra esfera de plasma à corrente (até 2x).
- **Arco Voltaico**: Eletrifica a corrente para causar dano contínuo ao toque.
- **Massa Crítica**: Aumenta tamanho e dano da esfera e cria ondas de choque em críticos.
- **Estalo Relâmpago**: Reduz a recarga e aumenta a força magnética do Estalo.
- **Supernova no Dash**: O Dash libera um anel de plasma que fere e empurra inimigos próximos.
- **Lâminas Satélites**: Adiciona lâminas giratórias ao redor de cada esfera.
- **Vampiro Cinético**: Aumenta a vida máxima e recupera vida a cada 10 acertos críticos.
- **Ricochete Explosivo**: Inimigos derrotados explodem, causando dano em área.
- **Ímã Quântico**: Aumenta o alcance de coleta e a carga de Vórtice por acerto.
- **Motor Hiperativo**: Aumenta a velocidade da nave e reduz a recarga do Dash.

---

## Estrutura do Projeto

```text
corrente-cinetica/
├── index.html   # Estrutura da interface (HUD, menus e overlays)
├── style.css    # Estilo visual neon e layout responsivo
├── game.js      # Motor de física, IA dos inimigos, ondas, upgrades e renderização
├── audio.js     # Motor de efeitos sonoros procedurais (Web Audio API)
└── README.md    # Documentação do projeto
```

---

## Como Executar Localmente

Você pode abrir o arquivo `index.html` diretamente no navegador ou iniciar um servidor HTTP local simples:

```bash
cd corrente-cinetica
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000` no navegador.
