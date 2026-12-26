# O Atlas das Águas — Denis e o Coração da Amazônia

Jogo educativo em 3D que roda no navegador. A criança navega de barco pelos
rios do Amazonas, passa por municípios como Manaus, Careiro da Várzea e
Novo Airão, encontra guardiões do folclore amazônico — Cobra Grande, Iara e
Curupira — e resolve desafios de matemática adaptados à idade, de 5 a 14 anos.

Tem missões em capítulos, oficina de melhorias do barco, áudio procedural e
progresso salvo no navegador.

## Para quem

Crianças e adolescentes de 5 a 14 anos, em casa ou na escola, que aprendem
matemática explorando a Amazônia brasileira: rios, municípios, folclore e
navegação fluvial.

## Como rodar

Pré-requisito: [Bun](https://bun.sh) ou Node.js recente.

```bash
bun install
bun run dev
```

Depois abra o endereço que o terminal mostrar (por padrão,
`http://localhost:3000`).

Com npm, os equivalentes são `npm install` e `npm run dev`.

## Como testar e buildar

```bash
bun run test    # testes da lógica de missões e do motor de matemática
bun run lint    # checagem de tipos com TypeScript
bun run build   # build de produção na pasta dist/
bun run preview # serve o build localmente para conferência
```

O jogo é uma página estática: o conteúdo de `dist/` pode ser publicado em
qualquer hospedagem de arquivos estáticos. Não precisa de servidor próprio,
banco de dados nem chave de API.

## Estrutura

```text
index.html              página de entrada
src/
  main.tsx              ponto de partida do React
  App.tsx               tela principal e fluxo do jogo
  components/           telas e diálogos (título, HUD, oficina, guardiões…)
  game/                 motor 3D, ambiente, missões e testes da lógica
  data/                 mundo (municípios, rios) e motor de matemática
  audio/                áudio procedural amazônico
  types/                tipos compartilhados do jogo
```

Tecnologias: React, TypeScript, Three.js para o 3D, Vite e Tailwind CSS.

## Licença

Ainda sem licença definida. Até o autor escolher uma, todos os direitos
estão reservados: o código pode ser lido, mas não reutilizado ou
redistribuído sem permissão.
