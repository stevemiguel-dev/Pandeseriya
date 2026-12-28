var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
import { DurableObject } from "cloudflare:workers";
var MAX_PLAYERS = 20;
var MAX_PER_SECOND = 20;
var FLOOD = 100;
var JOIN_TIMEOUT = 1e4;
var BOUNDS = { minx: 87, maxx: 113, minz: -8, maxz: 9 };
var COLORS = ["skin", "shirt", "pants", "hair", "apron", "cap"];
var STYLES = ["baker", "short", "bun", "pony", "long", "cap"];
var src_default = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/") return new Response("Pandeseriya multiplayer server is running.");
    if (pathname !== "/room/bayan") return new Response("Not found", { status: 404 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    if (!allowed(request.headers.get("Origin"), env)) return new Response("Origin not allowed", { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName("bayan")).fetch(request);
  }
};
function allowed(origin, env) {
  if (!origin) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return (env.ALLOWED_ORIGINS || "").split(",").includes(origin);
}
__name(allowed, "allowed");
var within = /* @__PURE__ */ __name((n, min, max) => Number.isFinite(n) && n >= min && n <= max, "within");
function readPosition(m) {
  if (!within(m.x, BOUNDS.minx, BOUNDS.maxx) || !within(m.z, BOUNDS.minz, BOUNDS.maxz) || !Number.isFinite(m.ry)) return null;
  return { x: m.x, z: m.z, ry: Math.atan2(Math.sin(m.ry), Math.cos(m.ry)), moving: m.moving === true };
}
__name(readPosition, "readPosition");
function readLook(look) {
  if (!look || !STYLES.includes(look.style)) return null;
  const clean = { style: look.style };
  for (const key of COLORS) {
    const c = look[key];
    if (c === void 0 && (key === "apron" || key === "cap")) continue;
    if (!Number.isInteger(c) || !within(c, 0, 16777215)) return null;
    clean[key] = c;
  }
  return clean;
}
__name(readLook, "readLook");
var BayanRoom = class extends DurableObject {
  static {
    __name(this, "BayanRoom");
  }
  fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    const reply = new Response(null, { status: 101, webSocket: client });
    const now = Date.now();
    let taken = 0;
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      const p = ws.deserializeAttachment();
      if (!p.player && now - p.opened > JOIN_TIMEOUT) ws.close(4001, "join timeout");
      else taken++;
    }
    if (taken >= MAX_PLAYERS) {
      server.accept();
      server.send(JSON.stringify({ type: "full" }));
      server.close(4e3, "room full");
      return reply;
    }
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID(), opened: now, second: now, count: 0, player: null });
    return reply;
  }
  webSocketMessage(ws, data) {
    if (ws.readyState !== 1) return;
    const me = ws.deserializeAttachment();
    const now = Date.now();
    if (now - me.second >= 1e3) {
      me.second = now;
      me.count = 0;
    }
    me.count++;
    ws.serializeAttachment(me);
    if (me.count > FLOOD) return this.drop(ws, 4002, "too many messages");
    if (me.count > MAX_PER_SECOND) return;
    if (typeof data !== "string" || data.length > 1e3) return;
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (!m) return;
    if (m.type === "join" && !me.player) {
      const pos = readPosition(m), look = readLook(m.look);
      if (!pos || !look) return this.drop(ws, 4003, "bad join");
      const players = this.others(ws).map(([, p]) => ({ id: p.id, look: p.player.look, ...p.player.pos }));
      me.player = { look, pos };
      ws.serializeAttachment(me);
      this.send(ws, { type: "welcome", id: me.id, players });
      this.broadcast(ws, { type: "join", id: me.id, look, ...pos });
    } else if (m.type === "move" && me.player) {
      const pos = readPosition(m);
      if (!pos) return;
      me.player.pos = pos;
      ws.serializeAttachment(me);
      this.broadcast(ws, { type: "move", id: me.id, ...pos });
    } else if (m.type === "look" && me.player) {
      const look = readLook(m.look);
      if (!look) return;
      me.player.look = look;
      ws.serializeAttachment(me);
      this.broadcast(ws, { type: "look", id: me.id, look });
    }
  }
  webSocketClose(ws) {
    this.drop(ws, 1e3, "bye");
  }
  webSocketError(ws) {
    this.drop(ws, 1011, "error");
  }
  // Tell everyone once that a player left, then close.
  drop(ws, code, reason) {
    const me = ws.deserializeAttachment();
    if (me.player) {
      me.player = null;
      ws.serializeAttachment(me);
      this.broadcast(ws, { type: "leave", id: me.id });
    }
    try {
      ws.close(code, reason);
    } catch {
    }
  }
  // Every joined player except this one.
  others(ws) {
    return this.ctx.getWebSockets().filter((o) => o !== ws && o.readyState === 1).map((o) => [o, o.deserializeAttachment()]).filter(([, p]) => p.player);
  }
  send(ws, message) {
    try {
      ws.send(JSON.stringify(message));
    } catch {
    }
  }
  broadcast(from, message) {
    for (const [ws] of this.others(from)) this.send(ws, message);
  }
};

// ../../../.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-BZlg5N/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../../.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-BZlg5N/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  BayanRoom,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
