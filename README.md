# KAXMOK Live 2027

Cloudflare Worker game overlay and YouTube live-chat reader.

## Chat reader setup

The reader is a separate Durable Object and does not modify the music/FFmpeg stream.

1. Install dependencies with `npm install`.
2. Set the secret used to protect control endpoints:
   `npx wrangler secret put INGEST_TOKEN`
3. Deploy:
   `npm run deploy`
4. Start reading the configured live video (default: `8glVIcMD8UM`) with an authenticated POST to:
   `/api/chat-reader/start`
   JSON body: `{}`
5. Check status with GET `/api/chat-reader/status`.
6. Stop with authenticated POST to `/api/chat-reader/stop`.

All POST requests to `/api/chat-reader/start` and `/api/chat-reader/stop` require the `x-ingest-token` header. The token must remain private; do not put it in a browser overlay or public repository.

Example status fields: `running`, `videoId`, `received`, `forwarded`, `lastMessageAt`, `lastPollAt`, and `lastError`.

The reader polls through a Durable Object alarm approximately every 10 seconds. It uses youtubei.js and does not consume YouTube Data API quota. Availability depends on YouTube's current live-chat response and the library's compatibility; this repository still requires deployment and a real live-stream test before it can be called operational.

## Game reader flow

Incoming messages are forwarded internally to the existing `GAME_ROOM` Durable Object at `/api/chat`. Game switching and answers are processed there. The music stream remains independent.
