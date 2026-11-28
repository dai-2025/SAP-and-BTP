// Prisma Compute service adapter for the Cloudflare Worker in
// `_worker-keep.js`. It serves the same HTTP endpoints (/, /start, /status,
// /check) through the worker's fetch handler, and reproduces the platform's
// cron trigger (`*/2 0 * * *` UTC = every 2 minutes during 08:00–09:59
// Beijing time) with an interval. Everything else in the worker is unchanged.
import http from "node:http";
import worker from "./_worker-keep.js";
import service from "./service.mjs";

const input = service.input();
const env = {
  EMAIL: input.email.expose(),
  PASSWORD: input.password.expose(),
  ...(input.chatId === undefined ? {} : { CHAT_ID: input.chatId.expose() }),
  ...(input.botToken === undefined ? {} : { BOT_TOKEN: input.botToken.expose() }),
};

const ctx = {
  waitUntil(promise) {
    Promise.resolve(promise).catch((error) =>
      console.error("[waitUntil]", error?.message || error)
    );
  },
};

const server = http.createServer((req, res) => {
  const host = req.headers.host ?? "localhost";
  const request = new Request(`http://${host}${req.url}`, {
    method: req.method,
    headers: { host },
  });
  worker
    .fetch(request, env, ctx)
    .then(async (response) => {
      res.statusCode = response.status;
      res.setHeader(
        "content-type",
        response.headers.get("content-type") ?? "text/plain; charset=utf-8"
      );
      res.end(await response.text());
    })
    .catch((error) => {
      console.error("[error]", error?.message || error);
      res.statusCode = 500;
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ ok: false, error: String(error) }));
    });
});

// Keep the process alive through transient network failures, like the
// worker runtime does for its cron handler.
process.on("uncaughtException", (error) =>
  console.error("[uncaughtException]", error?.message || error)
);
process.on("unhandledRejection", (error) =>
  console.error("[unhandledRejection]", error?.message || error)
);

// The Cloudflare cron trigger fired every 2 minutes; it only acted during the
// 08:00-09:59 Beijing keep-alive window, so check the window before monitoring.
const MONITOR_INTERVAL_MS = 2 * 60 * 1000;
setInterval(() => {
  const beijingHour = Number(
    new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(11, 13)
  );
  if (beijingHour === 8 || beijingHour === 9) {
    worker.scheduled(
      { cron: "*/2 0 * * *", scheduledTime: Date.now() },
      env,
      ctx
    );
  }
}, MONITOR_INTERVAL_MS).unref();

server.listen(service.port(), "0.0.0.0", () => {
  console.log(`[server] listening on 0.0.0.0:${service.port()}`);
});
