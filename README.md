# chat-front

Web client of a multi-tenant, real-time omnichannel chat platform. It talks to [chat-api](https://github.com/SoaresAriel88/chat-api) over HTTP and Socket.IO.

Part of the [chat-omnichannel](https://github.com/SoaresAriel88/chat-omnichannel) project.

## Features

- **Account flow:** register, email verification, login, forgot password and reset password (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/verify-reset-password`, `/reset-password`).
- **Real-time chat:** new messages, typing indicator, online users, and message updates through 18 Socket.IO events.
- **Messages:** edit, delete, reactions, quoted replies and quick-reply buttons.
- **Channels:** WhatsApp connection by QR code and a screen for external services.
- **Admin panel:** ban, unban and promote users.

## Tech stack

React, TypeScript, Vite, socket.io-client, axios, react-router and lucide-react.

## Getting started

Requirements: Node.js and a running [chat-api](https://github.com/SoaresAriel88/chat-api).

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### Environment variables

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL of the HTTP API, for example `http://localhost:3000` |
| `VITE_SOCKET_URL` | Base URL of the Socket.IO server, usually the same as the API |

Build for production with `npm run build`.

## Known limitations

- Connecting a Telegram channel from the interface is not implemented yet. The backend supports it.
- There are no automated tests yet.
- Some dependencies use the `latest` tag instead of pinned versions.

## Repository history

This repository is a clean snapshot of the project. The original development history was not published.

## Author

Ariel Soares Lobo · [LinkedIn](https://linkedin.com/in/ariel-soares772) · [GitHub](https://github.com/SoaresAriel88)
