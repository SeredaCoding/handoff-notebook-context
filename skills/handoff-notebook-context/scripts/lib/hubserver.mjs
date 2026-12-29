// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:16 | Tipo: melhoria | Motivo: Validar key no POST /api/capture e retornar erro 400/501 (v0.3.6) | Antes: sem validacao | Depois: 400 para key ausente e 501 quando capture nao existe
// @hist 28-12-2026 11:44 criação — Motivo: Botoes reais no hub local (v1.2.0) (Antes: acoes apenas por copiar comando → Depois: servidor HTTP local em 127.0.0.1 com estaticos do store e APIs de update/archive/status) · 28-12-2026 13:31 melhoria — Motivo: Hub interativo artesanal (v1.3.0) (Antes: APIs update/archive/status → Depois: tambem /api/topic e /api/project para triagem, rename e pin) · 28-12-2026 18:25 melhoria — Motivo: Acoes de manutencao /api/claim e /api/contributors (v0.2.6) (Antes: claims e contribuidores so por CLI → Depois: endpoints locais seguros para marcar claim done e atualizar contribuidores) · 29-12-2026 17:10 melhoria — Motivo: Endpoint local /api/checkpoint para salvar checkpoint do projeto (v0.3.3) (Antes: sem rota de checkpoint → Depois: POST /api/checkpoint com key validado e acao checkpoint) · 29-12-2026 17:35 melhoria — Motivo: Endpoints locais /api/deadend /api/decision /api/bookmark (v0.3.4) (Antes: sem rotas para dead ends, supersessao e bookmarks → Depois: POSTs validados ligados as actions correspondentes) · 29-12-2026 17:36 melhoria — Motivo: Validar key/id/sessionId nas novas rotas locais (v0.3.4) (Antes: sem validacao → Depois: 400 quando falta chave e 501 quando acao nao existe) · 29-12-2026 17:55 melhoria — Motivo: Endpoints /api/nudge e /api/settings (v0.3.5) (Antes: sem rotas de nudges/settings → Depois: POST /api/nudge e POST /api/settings ligados as actions) · 29-12-2026 18:15 melhoria — Motivo: Endpoint /api/capture para salvar captura/handoff draft (v0.3.6) (Antes: sem rota de captura → Depois: POST /api/capture com key validado e action capture)

// Local-only HTTP server for the global handoff hub. It serves the generated
// pages and project notebooks and exposes small JSON endpoints for one-click
// actions (update pages, archive/reactivate projects, status).

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".log": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req, limit = 65536) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("request body too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        reject(Object.assign(new Error("invalid JSON body"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function isInside(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

export function createHubServer({ store, output, actions }) {
  const storeRoot = path.resolve(store);
  const viewsRoot = path.resolve(output || path.join(storeRoot, "views"));
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      const pathname = decodeURIComponent(url.pathname || "/");
      const port = server.address() && server.address().port;
      const origin = req.headers.origin;
      if (origin && port) {
        const allowed = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
        if (!allowed.has(origin)) return sendJson(res, 403, { error: "forbidden origin" });
      }
      if (pathname === "/") {
        res.writeHead(302, { Location: "/views/index.html" });
        res.end();
        return;
      }
      if (pathname === "/api/status" && (req.method === "GET" || req.method === "POST")) {
        const result = await actions.status();
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/update" && req.method === "POST") {
        const body = await readBody(req);
        const result = await actions.update(body);
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/archive" && req.method === "POST") {
        const body = await readBody(req);
        const key = typeof body.key === "string" ? body.key.trim() : "";
        if (!key) return sendJson(res, 400, { error: "project key is required" });
        const result = await actions.archive({ key, archived: body.archived !== false });
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/topic" && req.method === "POST") {
        const body = await readBody(req);
        const gid = typeof body.gid === "string" ? body.gid.trim() : "";
        if (!gid) return sendJson(res, 400, { error: "topic id is required" });
        if (typeof actions.topic !== "function") return sendJson(res, 501, { error: "topic actions are not available" });
        const result = await actions.topic({ gid, action: body.action });
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/project" && req.method === "POST") {
        const body = await readBody(req);
        const key = typeof body.key === "string" ? body.key.trim() : "";
        if (!key) return sendJson(res, 400, { error: "project key is required" });
        if (typeof actions.project !== "function") return sendJson(res, 501, { error: "project actions are not available" });
        const result = await actions.project({ key, displayName: body.displayName, pinned: body.pinned });
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/claim" && req.method === "POST") {
        const body = await readBody(req);
        const key = typeof body.key === "string" ? body.key.trim() : "";
        const file = typeof body.file === "string" ? body.file.trim() : "";
        if (!key || !file) return sendJson(res, 400, { error: "project key and claim file are required" });
        if (typeof actions.claim !== "function") return sendJson(res, 501, { error: "claim actions are not available" });
        const result = await actions.claim({ key, file });
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/contributors" && req.method === "POST") {
        const body = await readBody(req);
        if (typeof actions.contributors !== "function") return sendJson(res, 501, { error: "contributor actions are not available" });
        const result = await actions.contributors(body || {});
        return sendJson(res, 200, result);
      }
      if (pathname === "/api/capture" && req.method === "POST") {
        const body = await readBody(req);
        if (!body.key) return sendJson(res, 400, { error: "project key is required" });
        if (typeof actions.capture !== "function") return sendJson(res, 501, { error: "capture actions are not available" });
        return sendJson(res, 200, await actions.capture(body));
      }
      if (pathname === "/api/nudge" && req.method === "POST") {
        const body = await readBody(req);
        if (!body.id) return sendJson(res, 400, { error: "nudge id is required" });
        if (typeof actions.nudge !== "function") return sendJson(res, 501, { error: "nudge actions are not available" });
        return sendJson(res, 200, await actions.nudge(body));
      }
      if (pathname === "/api/settings" && req.method === "POST") {
        const body = await readBody(req);
        if (typeof actions.settings !== "function") return sendJson(res, 501, { error: "settings actions are not available" });
        return sendJson(res, 200, await actions.settings(body || {}));
      }
      if (pathname === "/api/deadend" && req.method === "POST") {
        const body = await readBody(req);
        if (!body.key) return sendJson(res, 400, { error: "project key is required" });
        if (typeof actions.deadend !== "function") return sendJson(res, 501, { error: "dead end actions are not available" });
        return sendJson(res, 200, await actions.deadend(body));
      }
      if (pathname === "/api/decision" && req.method === "POST") {
        const body = await readBody(req);
        if (!body.id) return sendJson(res, 400, { error: "decision id is required" });
        if (typeof actions.decision !== "function") return sendJson(res, 501, { error: "decision actions are not available" });
        return sendJson(res, 200, await actions.decision(body));
      }
      if (pathname === "/api/bookmark" && req.method === "POST") {
        const body = await readBody(req);
        if (!body.sessionId) return sendJson(res, 400, { error: "session id is required" });
        if (typeof actions.bookmark !== "function") return sendJson(res, 501, { error: "bookmark actions are not available" });
        return sendJson(res, 200, await actions.bookmark(body));
      }
      if (pathname === "/api/checkpoint" && req.method === "POST") {
        const body = await readBody(req);
        const key = typeof body.key === "string" ? body.key.trim() : "";
        if (!key) return sendJson(res, 400, { error: "project key is required" });
        if (typeof actions.checkpoint !== "function") return sendJson(res, 501, { error: "checkpoint actions are not available" });
        const result = await actions.checkpoint({ ...body, key });
        return sendJson(res, 200, result);
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        return sendJson(res, 405, { error: "method not allowed" });
      }
      const clean = pathname.replace(/^\/+/, "");
      if (!clean || clean.includes("\0")) return sendJson(res, 404, { error: "not found" });
      const segments = clean.split("/");
      if (segments.some((s) => s === ".." || s.startsWith("."))) return sendJson(res, 404, { error: "not found" });
      let filePath;
      if (segments[0] === "views") {
        filePath = path.resolve(viewsRoot, ...segments.slice(1));
        if (!isInside(viewsRoot, filePath)) return sendJson(res, 404, { error: "not found" });
      } else {
        filePath = path.resolve(storeRoot, ...segments);
        if (!isInside(storeRoot, filePath)) return sendJson(res, 404, { error: "not found" });
        if (isInside(viewsRoot, filePath) && !isInside(storeRoot, viewsRoot)) {
          // custom output outside the store cannot be reached by store-relative paths
        }
      }
      let stat;
      try {
        stat = fs.statSync(filePath);
      } catch {
        return sendJson(res, 404, { error: "not found" });
      }
      if (!stat.isFile()) return sendJson(res, 404, { error: "not found" });
      const ext = path.extname(filePath).toLowerCase();
      const headers = {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Content-Length": stat.size,
        "Cache-Control": ext === ".html" || ext === ".json" ? "no-store" : "no-cache",
        "X-Content-Type-Options": "nosniff",
      };
      res.writeHead(200, headers);
      if (req.method === "HEAD") {
        res.end();
        return;
      }
      fs.createReadStream(filePath)
        .on("error", () => {
          if (!res.headersSent) res.writeHead(500);
          res.end();
        })
        .pipe(res);
    } catch (error) {
      const status = error && Number.isInteger(error.status) ? error.status : error && error.code === 2 ? 400 : 500;
      if (!res.headersSent) sendJson(res, status, { error: error && error.message ? error.message : String(error) });
      else res.end();
    }
  });
  return server;
}

export function openBrowser(url) {
  try {
    let command, args;
    if (process.platform === "win32") {
      command = "cmd";
      args = ["/c", "start", "", url];
    } else if (process.platform === "darwin") {
      command = "open";
      args = [url];
    } else {
      command = "xdg-open";
      args = [url];
    }
    const child = spawn(command, args, { detached: true, stdio: "ignore", windowsHide: true });
    child.unref();
    return true;
  } catch {
    return false;
  }
}

export function startHubServer({ store, output, port = 4173, open = true, actions, host = "127.0.0.1" } = {}) {
  const server = createHubServer({ store, output, actions });
  const startPort = Number.isInteger(port) && port >= 0 ? port : 4173;
  return new Promise((resolve, reject) => {
    let attempt = 0;
    const tryListen = () => {
      const candidate = startPort === 0 ? 0 : startPort + attempt;
      const onError = (error) => {
        if (error && error.code === "EADDRINUSE" && startPort !== 0 && attempt < 20) {
          attempt++;
          server.off("error", onError);
          tryListen();
          return;
        }
        reject(error);
      };
      server.once("error", onError);
      server.listen(candidate, host, () => {
        server.off("error", onError);
        const actualPort = server.address().port;
        const url = `http://${host}:${actualPort}/views/index.html`;
        if (open) openBrowser(url);
        resolve({
          server,
          port: actualPort,
          host,
          url,
          close: () => new Promise((res) => server.close(() => res())),
        });
      });
    };
    tryListen();
  });
}
