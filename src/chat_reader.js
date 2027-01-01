import { Innertube, YTNodes } from "youtubei.js/cf-worker";

const DEFAULT_VIDEO_ID = "8glVIcMD8UM";
const POLL_INTERVAL_MS = 10_000;
const MAX_SEEN_IDS = 300;

export class ChatReader {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async load() {
    return await this.ctx.storage.get("reader") || {
      running: false,
      videoId: this.env.LIVE_VIDEO_ID || DEFAULT_VIDEO_ID,
      received: 0,
      forwarded: 0,
      lastMessageAt: null,
      lastPollAt: null,
      lastError: null,
      seen: []
    };
  }

  async fetch(request) {
    const url = new URL(request.url);
    const state = await this.load();

    if (url.pathname === "/api/chat-reader/status" && request.method === "GET") {
      const { seen, ...publicState } = state;
      return Response.json({ ok: true, ...publicState });
    }

    if (request.method !== "POST") {
      return Response.json({ error: "method not allowed" }, { status: 405 });
    }

    let body = {};
    try { body = await request.json(); } catch {}

    if (url.pathname === "/api/chat-reader/start") {
      const videoId = String(body.videoId || state.videoId || DEFAULT_VIDEO_ID).trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return Response.json({ error: "videoId must be an 11-character YouTube video ID" }, { status: 400 });
      }
      state.running = true;
      state.videoId = videoId;
      state.lastError = null;
      await this.ctx.storage.put("reader", state);
      await this.ctx.storage.setAlarm(Date.now() + 100);
      const { seen, ...publicState } = state;
      return Response.json({ ok: true, message: "Chat reader scheduled", ...publicState });
    }

    if (url.pathname === "/api/chat-reader/stop") {
      state.running = false;
      await this.ctx.storage.put("reader", state);
      await this.ctx.storage.deleteAlarm();
      const { seen, ...publicState } = state;
      return Response.json({ ok: true, message: "Chat reader stopped", ...publicState });
    }

    return Response.json({ error: "not found" }, { status: 404 });
  }

  async alarm() {
    const state = await this.load();
    if (!state.running) return;

    state.lastPollAt = new Date().toISOString();
    try {
      const yt = await Innertube.create({
        generate_session_locally: true,
        retrieve_player: false,
        enable_session_cache: true
      });
      const info = await yt.getInfo(state.videoId);
      const livechat = info.getLiveChat();
      const seen = new Set(state.seen || []);
      let receivedThisPoll = 0;
      const pending = new Set();

      await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          resolve();
        };
        const timeout = setTimeout(finish, 7000);

        livechat.on("error", (error) => {
          state.lastError = String(error?.message || error).slice(0, 300);
          finish();
        });
        livechat.on("end", finish);

        livechat.on("chat-update", (action) => {
          const task = (async () => {
          try {
            if (!action.is(YTNodes.AddChatItemAction)) return;
            const item = action.as(YTNodes.AddChatItemAction).item;
            if (!item || item.type !== "LiveChatTextMessage") return;

            const chatItem = item.as(YTNodes.LiveChatTextMessage);
            const name = String(chatItem.author?.name || "Viewer").replace(/^@/, "").slice(0, 32);
            const message = String(chatItem.message || "").trim().slice(0, 500);
            if (!message) return;

            const timestamp = item.hasKey("timestamp") ? String(item.timestamp) : "";
            const id = String(item.id || [name, timestamp, message].join("|"));
            if (seen.has(id)) return;

            seen.add(id);
            state.seen.push(id);
            if (state.seen.length > MAX_SEEN_IDS) state.seen = state.seen.slice(-MAX_SEEN_IDS);

            state.received = (state.received || 0) + 1;
            state.lastMessageAt = new Date().toISOString();
            receivedThisPoll++;

            const gameId = this.env.GAME_ROOM.idFromName("kaxmok-main");
            const gameRoom = this.env.GAME_ROOM.get(gameId);
            const response = await gameRoom.fetch("https://game-room/api/chat", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name, message })
            });
            if (response.ok) state.forwarded = (state.forwarded || 0) + 1;
          } catch (error) {
            state.lastError = String(error?.message || error).slice(0, 300);
          }
          })();
          pending.add(task);
          task.finally(() => pending.delete(task));
        });

        livechat.start();
      });

      await Promise.allSettled([...pending]);
      livechat.stop();
      if (receivedThisPoll || !state.lastError) state.lastError = null;
    } catch (error) {
      state.lastError = String(error?.message || error).slice(0, 300);
    }

    await this.ctx.storage.put("reader", state);
    if (state.running) await this.ctx.storage.setAlarm(Date.now() + POLL_INTERVAL_MS);
  }
}
