# O Atlas das Águas — Denis e o Coração da Amazônia

Jogo educativo em 3D que roda no navegador. A criança navega de barco pelos
rios do Amazonas e reacende os seis faróis do rio antes da grande cheia:
Manaus, Encontro das Águas, Careiro da Várzea, Novo Airão, Itacoatiara e
Parintins. No caminho encontra guardiões do folclore amazônico — Cobra
Grande, Iara e Curupira —, foge da pressa da Veloz do Rio e resolve
desafios de matemática do mundo real para o ensino fundamental, 6º ao 9º
ano, em duas faixas.

Tem história com fases por município, perseguição, oficina de melhorias
do barco, áudio procedural, progresso salvo no navegador e, com os seis
faróis acesos, a trava final do Atlas: três voltas que juntam a matemática
da viagem. Depois do final, o modo Rio Livre continua a navegação.

## Para quem

Alunos do ensino fundamental, 6º ao 9º ano, em casa ou na escola, que aprendem
matemática explorando a Amazônia brasileira: rios, municípios, folclore e
navegação fluvial.

O jogador ou o professor escolhe a faixa na tela inicial. Ela fica salva com a
história e pode ser trocada na pausa, sem perder progresso:

- **6º e 7º ano:** proporção, fração e porcentagem em situações concretas.
- **8º e 9º ano:** equações, sistemas, funções e a melhor escolha entre limites
  (preço, prazo, combustível, área).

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
public/                 manifesto de instalação e ícone em SVG
scripts/                gera os ícones PNG a partir do SVG durante o build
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

### Diálogos

Todo diálogo usa `ModalShell`: só o corpo rola, o resto fica fixo. Nada de
coluna longa de texto em que é preciso rolar para saber o que aconteceu.

1. **Resposta junto da ação:** erro, excesso, dica e acerto vão em `feedback`,
   logo acima do rodapé. O aviso do HUD fica atrás do diálogo e não conta.
2. **Limites sempre à vista:** totais, medidas e dados da conta vão em `status`.
3. **Cartões curtos:** grade de duas ou mais colunas quando couber, uma linha
   por item e descrição só quando pedida.
4. **Ação principal no `footer`:** se estiver desativada, o motivo aparece em
   `feedback` ou no próprio botão.
5. **Fechar sempre visível:** passe `onClose`. Omita só nas etapas obrigatórias
   (as mesmas de `backLogic.ts`), e use `closeOnBackdrop` só quando um toque
   fora não perder escolha nem conta em andamento.

Quando um botão fixo troca de função no mesmo lugar, `useDoubleTapGuard` evita
que um toque duplo pule a explicação. `modalShell.test.tsx` cobra estas regras.

## Licença

Ainda sem licença definida. Até o autor escolher uma, todos os direitos
estão reservados: o código pode ser lido, mas não reutilizado ou
redistribuído sem permissão.

## Como jogar

O loop do jogo: navegar pelo rio, descobrir um porto, pescar e negociar na
feira, resolver a matemática da viagem (carga, rota, combustível, orçamento)
e desbloquear o próximo trecho até despertar os Guardiões.

- **Celular:** joystick virtual para andar e navegar, botão TURBO/CORRER e
  botão grande para interagir. Arraste a tela para olhar em volta.
- **Computador:** WASD ou setas, SHIFT para turbo/correr, E para interagir,
  M abre o Atlas, I a mochila, Esc pausa.
- **Voltar (botão do celular ou do navegador):** fecha a tela aberta ou pausa
  o jogo; voltar de novo, sem tocar na tela, sai da página.
- **Histórias salvas:** são três espaços na tela inicial. Para mudar de um
  para outro, use "Trocar de história" na pausa.
- **Tela cheia:** botão na tela inicial e na pausa, nos navegadores que
  permitem. Sair da tela cheia no meio do jogo (Esc ou voltar) pausa o jogo.

Regras que o jogo ensina de verdade: pesca com **defeso** e **tamanho
mínimo** (peixe pequeno e espécie protegida voltam para a água e rendem
respeito), a conta da feira é exatamente o valor pago ou recebido, e o
progresso — incluindo onde você parou no rio — fica salvo neste navegador.
Nenhum dado da criança é coletado ou enviado para fora do aparelho.

## Instalar o jogo

- **Android e computador (Chrome, Edge):** botão "Instalar o jogo" na tela
  inicial, quando o navegador oferece a instalação.
- **iPhone e iPad (Safari):** Compartilhar → Adicionar à Tela de Início.

Se a instalação for cancelada, o botão some até o navegador oferecer de novo,
o que costuma exigir recarregar a página: cada oferta do navegador só abre o
diálogo uma vez.

No iPhone e no iPad, o jogo instalado guarda as histórias separadas do Safari:
as que foram salvas no Safari não aparecem no jogo instalado, e vice-versa. Vale
instalar antes de começar uma história.

O jogo instalado ainda precisa de internet para abrir: não há service worker, de
propósito, para que uma versão antiga nunca fique presa no aparelho.
