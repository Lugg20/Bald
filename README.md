# BALDZOMBIES

Jogo multiplayer top-down de sobrevivência zumbi (HTML/CSS/JS + Node.js + Socket.IO). Servidor autoritativo: movimento, infecção, tiros, barricadas, itens e vitória são decididos no servidor.

## Estrutura
```
baldzombies/
├─ package.json  config.js  server.js
├─ server/  map.js (mapa+colisão) · room.js (lógica da partida) · rooms.js (salas/reconexão)
├─ public/  index.html · css/style.css · js/{net,input,render,main}.js
└─ test/simulate.js  (teste headless da lógica)
```

## Rodar localmente
```bash
npm install
npm start          # http://localhost:3000
npm test           # simula lobby, tiro, barricada, infecção e vitória
```
Para testar sozinho, abra duas abas do navegador (mínimo de 2 jogadores). No celular, use o IP da sua máquina na mesma rede (ex.: http://192.168.0.10:3000).

Variáveis opcionais: `PORT`, `ROUND_SECONDS` (padrão 150), `MIN_PLAYERS` (2), `MAX_PLAYERS` (16).

## Publicar no Render
1. Suba a pasta para um repositório no GitHub.
2. Render → New → Web Service → conecte o repositório.
3. Runtime Node · Build Command `npm install` · Start Command `npm start`.
4. (Opcional) Health Check Path `/health`; em Environment defina `ROUND_SECONDS`.
5. Abra a URL `.onrender.com`. No plano gratuito o serviço "dorme" após inatividade (o primeiro acesso demora).

## Como jogar
- PLAY entra em uma sala pública; "Sala privada" cria/entra por código (até 6 letras/números).
- Lobby → contagem (10s) → rodada. Zumbis sorteados (1 a cada 5 jogadores) ficam parados 6s.
- Zumbi encosta no humano: 2,5s de infecção (lento), depois vira zumbi. Antídoto (cruz vermelha) cura quem está infectado.
- Humanos: tiro atordoa zumbi (1,6s), madeira vira barricada (zumbis a destroem), arbustos e casas escondem de zumbis (visíveis só de perto).
- Humanos vencem se o tempo acabar com algum vivo; zumbis vencem ao infectar todos.
- Quem cair da conexão tem 25s para voltar (reconecta sozinho, mesmo humano/zumbi, mesma posição). Quem entra no meio da rodada espera como espectador.
