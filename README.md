# 🃏 HDP Online — Juego de Cartas Multijugador

> El juego de cartas más irreverente. Juega con amigos en tiempo real desde cualquier dispositivo.
> Inspirado en *Cards Against Humanity*.

![Tech Stack](https://img.shields.io/badge/React-18-blue) ![Node](https://img.shields.io/badge/Node.js-18+-green) ![Socket.io](https://img.shields.io/badge/Socket.io-4.7-orange) ![Tailwind](https://img.shields.io/badge/TailwindCSS-3.4-teal)

---

## 🎮 ¿Cómo se juega?

1. **Crea o únete** a una sala con un código de 5 letras
2. **Cada ronda**: un jugador es el **Juez** y todos ven una **carta negra** con una frase incompleta
3. **Los demás** eligen una carta blanca de su mano para completar la frase
4. El servidor **mezcla las respuestas** (modo anónimo)
5. El **Juez** elige la más graciosa
6. El ganador de la ronda suma **1 punto**
7. Gana quien llegue a **6 puntos** (o el que más tenga en 30 rondas)

---

## ✨ Funcionalidades

- 🌐 **Multijugador en tiempo real** — hasta 10 jugadores por sala
- 📱 **Mobile-first** — funciona en celular, tablet y PC
- ⚖️ **Modo Juez anónimo** — no sabes quién envió qué
- ⏱️ **Temporizadores automáticos** — 40s para enviar, 30s para juzgar
- 😂 **Reacciones con emojis** — reacciona a las cartas de otros
- 🎲 **Carta random** — úsala 1 vez por partida para cambiar una carta
- 🔥 **Modo remontada** — extra card si estás 3 pts atrás del líder
- 📜 **Historial de rondas** — revive los mejores momentos
- 🃏 **65+ cartas negras** y **210+ cartas blancas** en español
- 🎊 **Animación confetti** cuando ganas

---

## 🗂 Estructura del repositorio

```
hdp-online-game/
├── client/                    # Frontend React + Vite
│   ├── src/
│   │   ├── components/        # Componentes reutilizables
│   │   │   ├── BlackCard.jsx
│   │   │   ├── WhiteCard.jsx
│   │   │   ├── ScoreBoard.jsx
│   │   │   ├── PlayerList.jsx
│   │   │   ├── ReactionBar.jsx
│   │   │   ├── Timer.jsx
│   │   │   └── Toast.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx       # Crear/unirse a sala
│   │   │   ├── Lobby.jsx      # Sala de espera
│   │   │   └── Game.jsx       # Partida en curso
│   │   ├── hooks/
│   │   │   └── useSocket.js   # Hook de Socket.io
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── vercel.json
├── server/                    # Backend Node.js + Express
│   ├── server.js              # Entry point
│   ├── socket.js              # Eventos Socket.io
│   ├── rooms.js               # Gestión de salas
│   ├── gameLogic.js           # Lógica del juego
│   └── data/
│       ├── blackCards.json    # 65+ cartas negras
│       └── whiteCards.json    # 210+ cartas blancas
├── render.yaml                # Config deploy backend
├── package.json
├── .gitignore
└── README.md
```

---

## 🚀 Instalación local

### Requisitos
- Node.js 18+
- npm 9+

### 1. Clonar el repositorio

```bash
git clone https://github.com/TU_USUARIO/hdp-online-game.git
cd hdp-online-game
```

### 2. Instalar dependencias

```bash
# Backend
cd server && npm install && cd ..

# Frontend
cd client && npm install && cd ..
```

### 3. Variables de entorno

```bash
# En client/, copia el ejemplo:
cp client/.env.example client/.env
```

El archivo `client/.env` debe contener:
```env
VITE_SERVER_URL=http://localhost:3001
```

### 4. Ejecutar en desarrollo

**Terminal 1 — Backend:**
```bash
cd server
node server.js
# o con auto-reload:
npx nodemon server.js
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173) en tu navegador.

---

## 🌐 Deploy con URL pública gratuita

### Backend → Render.com (gratis)

1. Ve a [render.com](https://render.com) y crea una cuenta
2. Crea un **New Web Service**
3. Conecta tu repositorio de GitHub
4. Configuración:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Agrega variable de entorno:
   - `CLIENT_URL` → `https://tu-app.vercel.app` *(tu URL de Vercel, la agregas después)*
6. Deploy → obtendrás una URL como `https://hdp-game.onrender.com`

### Frontend → Vercel (gratis)

1. Ve a [vercel.com](https://vercel.com) y crea una cuenta
2. Importa tu repositorio de GitHub
3. Configuración:
   - **Root Directory:** `client`
   - **Framework:** Vite
4. Agrega variable de entorno:
   - `VITE_SERVER_URL` → `https://hdp-game.onrender.com` *(tu URL de Render)*
5. Deploy → obtendrás una URL como `https://hdp-game.vercel.app`

### ⚠️ Paso final: actualiza CORS en Render

Vuelve a Render y actualiza la variable `CLIENT_URL` con tu URL de Vercel. Redeploy.

---

## 🔌 Eventos Socket.io

### Cliente → Servidor
| Evento | Payload | Descripción |
|--------|---------|-------------|
| `createRoom` | `{ playerName }` | Crear nueva sala |
| `joinRoom` | `{ roomCode, playerName }` | Unirse a sala existente |
| `leaveRoom` | — | Abandonar sala |
| `startGame` | — | Iniciar partida (solo host) |
| `submitCard` | `{ cardIds: [] }` | Enviar carta(s) |
| `judgePick` | `{ submissionIndex }` | Juez elige ganador |
| `reactCard` | `{ submissionPlayerId, emoji }` | Reaccionar a carta |
| `useRandomCard` | — | Usar poder de carta random |

### Servidor → Cliente
| Evento | Descripción |
|--------|-------------|
| `roomUpdate` | Estado actualizado de la sala |
| `gameStart` | La partida comenzó |
| `roundStart` | Nueva ronda iniciada |
| `cardsReceived` | Mano del jugador |
| `submissionsRevealed` | Cartas anónimas para el juez |
| `reactionUpdate` | Actualización de reacciones |
| `roundWinner` | Ganador de la ronda |
| `scoreUpdate` | Puntajes actualizados |
| `gameEnd` | Fin de partida |
| `playerLeft` | Jugador abandonó |

---

## 🧩 Formato de cartas

### Cartas negras (`blackCards.json`)
```json
[
  {
    "id": 1,
    "text": "Soy el genio de la lámpara. ¿Qué deseas?",
    "pick": 1
  },
  {
    "id": 2,
    "text": "La nueva dieta consiste en ____ y ____.",
    "pick": 2
  }
]
```

### Cartas blancas (`whiteCards.json`)
```json
[
  { "id": 1, "text": "Un volquete lleno de cadáveres" },
  { "id": 2, "text": "Llorar en el baño del trabajo" }
]
```

---

## 🛡️ Seguridad implementada

- ✅ Un jugador solo puede enviar una carta por ronda
- ✅ Solo el juez puede elegir el ganador
- ✅ Validación de cartas en mano del jugador
- ✅ Manejo de desconexiones (rotación de juez, fin de partida)
- ✅ Modo anónimo (el juez no ve nombres)
- ✅ Auto-envío si el tiempo se agota
- ✅ Auto-elección de ganador si el juez no responde

---

## 📱 Compatibilidad

- ✅ Mobile (iOS/Android)
- ✅ Tablet
- ✅ Desktop
- ✅ Todos los navegadores modernos

---

## 📄 Licencia

MIT — Úsalo, modifícalo, compártelo. Solo para adultos. 🔞

---

*HDP Online — Hecho con ❤️ y mucho humor negro*
