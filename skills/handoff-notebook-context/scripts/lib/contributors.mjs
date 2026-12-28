// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 28-12-2026 16:30 | Tipo: criacao | Motivo: Sincronizar contribuidores do GitHub com cache local e avatares (v0.1.2) | Antes: hub sem dados de contribuidores | Depois: modulo de sync pela API publica, cache atomico, avatares locais e fallback offline

// Optional GitHub contributors sync for the global hub.
// Network access happens only when syncContributors() is called explicitly;
// hub builds read the local cache and never fetch remote data.

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { ensureDir, oneLine, readJson, scrubAbsolutePaths, sha256, writeJsonAtomic } from "./common.mjs";

export const DEFAULT_CONTRIBUTORS_REPO = "SeredaCoding/handoff-notebook-context";
const CACHE_VERSION = 1;
const MAX_AVATAR_BYTES = 512 * 1024;
const FETCH_TIMEOUT_MS = 10000;
const MAX_CONTRIBUTOR_PAGES = 5;

export function defaultContributorsConfig() {
  return {
    repo: DEFAULT_CONTRIBUTORS_REPO,
    founder: "",
    limit: 12,
    avatarSize: 96,
    ttlHours: 24,
    autoSync: false,
  };
}

export function normalizeContributorsConfig(raw) {
  const def = defaultContributorsConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return def;
  const repoRaw = String(raw.repo == null ? def.repo : raw.repo).trim();
  const repo = !repoRaw
    ? ""
    : /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repoRaw)
      ? repoRaw
      : def.repo;
  const founder = String(raw.founder == null ? "" : raw.founder).trim().replace(/^@/, "").slice(0, 60);
  const limitNum = Number(raw.limit);
  const limit = Number.isInteger(limitNum) && limitNum >= 1 && limitNum <= 50 ? limitNum : def.limit;
  const sizeNum = Number(raw.avatarSize);
  const avatarSize = Number.isInteger(sizeNum) && sizeNum >= 32 && sizeNum <= 460 ? sizeNum : def.avatarSize;
  const ttlNum = Number(raw.ttlHours);
  const ttlHours = Number.isFinite(ttlNum) && ttlNum >= 1 && ttlNum <= 720 ? ttlNum : def.ttlHours;
  return { repo, founder, limit, avatarSize, ttlHours, autoSync: Boolean(raw.autoSync) };
}

export function contributorsCachePath(store) {
  return path.join(store, "hub-contributors.json");
}

export function contributorsAvatarDir(store) {
  return path.join(store, "contributors-avatars");
}

function parseRepo(repo) {
  const value = String(repo || "").trim();
  const match = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(value);
  if (!match) throw new Error(`invalid GitHub repository: ${value || "(empty)"}`);
  return { owner: match[1], name: match[2], full: `${match[1]}/${match[2]}` };
}

function githubToken(options = {}) {
  if (options.token !== undefined) return String(options.token || "").trim();
  return String(process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "").trim();
}

function githubApiBase(options = {}) {
  return String(options.apiBase || process.env.HANDOFF_GITHUB_API || "https://api.github.com").replace(/\/+$/, "");
}

function headerValue(response, name) {
  if (!response || !response.headers) return "";
  if (typeof response.headers.get === "function") return String(response.headers.get(name) || "");
  const lower = name.toLowerCase();
  const key = Object.keys(response.headers).find((k) => k.toLowerCase() === lower);
  return key ? String(response.headers[key] || "") : "";
}

async function fetchWithTimeout(fetchImpl, url, options = {}) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), options.timeoutMs || FETCH_TIMEOUT_MS) : null;
  try {
    return await fetchImpl(url, { ...options, ...(controller ? { signal: controller.signal } : {}) });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function httpError(prefix, response, bodyText = "") {
  const status = response && Number(response.status) || 0;
  const detail = oneLine(scrubAbsolutePaths(bodyText || ""), 140);
  return new Error(`${prefix}: HTTP ${status}${detail ? ` (${detail})` : ""}`);
}

async function fetchJson(fetchImpl, url, headers = {}) {
  const response = await fetchWithTimeout(fetchImpl, url, { headers: { "Accept": "application/vnd.github+json", "User-Agent": "handoff-notebook-context-hub", ...headers } });
  if (response.status === 304) return { status: 304, data: null, etag: headerValue(response, "etag"), link: headerValue(response, "link") };
  const text = await response.text();
  if (!response.ok) throw httpError(`GitHub request failed for ${url}`, response, text);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`GitHub returned invalid JSON for ${url}`);
  }
  return { status: response.status, data, etag: headerValue(response, "etag"), link: headerValue(response, "link") };
}

function nextLink(linkHeader) {
  const match = /<([^>]+)>;\s*rel="next"/.exec(String(linkHeader || ""));
  return match ? match[1] : "";
}

function avatarFilename(login, ext) {
  const safe = String(login || "user").replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 40) || "user";
  const hash = createHash("sha1").update(String(login || "").toLowerCase()).digest("hex").slice(0, 8);
  return `${safe}-${hash}.${ext}`;
}

function imageExt(contentType) {
  const type = String(contentType || "").toLowerCase().split(";")[0].trim();
  if (type === "image/jpeg" || type === "image/jpg") return "jpg";
  if (type === "image/webp") return "webp";
  if (type === "image/gif") return "gif";
  return "png";
}

function mimeFromFile(file) {
  const ext = path.extname(String(file || "")).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/png";
}

function avatarUrlFor(item, size) {
  const raw = String((item && item.avatar_url) || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    url.searchParams.set("s", String(size));
    return url.toString();
  } catch {
    return raw;
  }
}

async function downloadAvatar(fetchImpl, store, login, url, size) {
  if (!url) return null;
  const response = await fetchWithTimeout(fetchImpl, avatarUrlFor({ avatar_url: url }, size), { headers: { "User-Agent": "handoff-notebook-context-hub", "Accept": "image/*" } });
  if (!response.ok) throw new Error(`avatar HTTP ${response.status}`);
  const contentType = headerValue(response, "content-type") || "image/png";
  if (!contentType.toLowerCase().startsWith("image/")) throw new Error("avatar response is not an image");
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length || buffer.length > MAX_AVATAR_BYTES) throw new Error("avatar size is invalid");
  const dir = contributorsAvatarDir(store);
  ensureDir(dir);
  const file = avatarFilename(login, imageExt(contentType));
  const full = path.join(dir, file);
  const tmp = `${full}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, full);
  return { file, bytes: buffer.length };
}

function loadCacheRaw(store) {
  const cachePath = contributorsCachePath(store);
  if (!fs.existsSync(cachePath)) return null;
  try {
    const data = readJson(cachePath, null);
    if (!data || typeof data !== "object" || !Array.isArray(data.contributors)) return null;
    return data;
  } catch {
    return null;
  }
}

export function readContributorsCache(store, rawConfig) {
  const config = normalizeContributorsConfig(rawConfig);
  if (!config.repo) return null;
  const cache = loadCacheRaw(store);
  if (!cache) return null;
  if (String(cache.repo || "").toLowerCase() !== config.repo.toLowerCase()) return null;
  return cache;
}

function avatarFileExists(store, file) {
  if (!file || typeof file !== "string" || file.includes("/") || file.includes("\\") || file.includes("..")) return false;
  try {
    return fs.statSync(path.join(contributorsAvatarDir(store), file)).isFile();
  } catch {
    return false;
  }
}

function avatarDataUri(store, file) {
  if (!avatarFileExists(store, file)) return "";
  try {
    const buffer = fs.readFileSync(path.join(contributorsAvatarDir(store), file));
    if (!buffer.length || buffer.length > MAX_AVATAR_BYTES) return "";
    return `data:${mimeFromFile(file)};base64,${buffer.toString("base64")}`;
  } catch {
    return "";
  }
}

export function buildContributorsForHub(store, rawConfig) {
  const config = normalizeContributorsConfig(rawConfig);
  const base = {
    configured: Boolean(config.repo),
    synced: false,
    repo: config.repo || "",
    repoUrl: config.repo ? `https://github.com/${config.repo}` : "",
    description: "",
    owner: "",
    founder: null,
    contributors: [],
    totalContributors: 0,
    fetchedAt: null,
    source: "",
    limit: config.limit,
  };
  if (!config.repo) return { data: base, fingerprint: "none" };
  const cache = readContributorsCache(store, config);
  if (!cache) return { data: base, fingerprint: sha256(`missing:${config.repo}`) };
  const contributors = (cache.contributors || []).map((item) => ({
    login: String(item.login || ""),
    name: String(item.name || item.login || ""),
    htmlUrl: String(item.htmlUrl || ""),
    contributions: Number(item.contributions) || 0,
    rank: Number(item.rank) || 0,
    isFounder: Boolean(item.isFounder),
    avatar: avatarDataUri(store, item.avatarFile),
  }));
  const founderRaw = cache.founder || contributors.find((item) => item.isFounder) || null;
  const founder = founderRaw
    ? {
        login: String(founderRaw.login || ""),
        name: String(founderRaw.name || founderRaw.login || ""),
        htmlUrl: String(founderRaw.htmlUrl || ""),
        contributions: Number(founderRaw.contributions) || 0,
        rank: founderRaw.rank ? Number(founderRaw.rank) : null,
        avatar: founderRaw.avatar || avatarDataUri(store, founderRaw.avatarFile),
      }
    : null;
  const data = {
    configured: true,
    synced: true,
    repo: String(cache.repo || config.repo),
    repoUrl: String(cache.repoUrl || `https://github.com/${cache.repo || config.repo}`),
    description: String(cache.description || ""),
    owner: String(cache.owner || ""),
    founder,
    contributors,
    totalContributors: Number(cache.totalContributors) || contributors.length,
    fetchedAt: cache.fetchedAt || null,
    source: cache.source || "github",
    limit: config.limit,
  };
  const avatarStats = [founder?.avatarFile, ...(cache.contributors || []).map((c) => c.avatarFile)]
    .filter(Boolean)
    .map((file) => {
      try {
        const st = fs.statSync(path.join(contributorsAvatarDir(store), file));
        return `${file}:${st.size}:${Math.round(st.mtimeMs)}`;
      } catch {
        return `${file}:missing`;
      }
    });
  const fingerprint = sha256(JSON.stringify({ cache: cache.fetchedAt, repo: cache.repo, etag: cache.etag, contributors: data.contributors.map((c) => [c.login, c.contributions, c.avatar ? "img" : "initials"]), avatarStats }));
  return { data, fingerprint };
}

export function contributorsStatus(store, rawConfig) {
  const config = normalizeContributorsConfig(rawConfig);
  const cache = readContributorsCache(store, config);
  if (!cache) {
    return {
      ok: true,
      configured: Boolean(config.repo),
      synced: false,
      repo: config.repo || "",
      cachePath: contributorsCachePath(store),
      totalContributors: 0,
      founder: null,
      fetchedAt: null,
    };
  }
  return {
    ok: true,
    configured: true,
    synced: true,
    repo: cache.repo,
    repoUrl: cache.repoUrl || `https://github.com/${cache.repo}`,
    cachePath: contributorsCachePath(store),
    totalContributors: Number(cache.totalContributors) || (cache.contributors || []).length,
    founder: cache.founder ? { login: cache.founder.login, name: cache.founder.name || cache.founder.login, contributions: Number(cache.founder.contributions) || 0 } : null,
    fetchedAt: cache.fetchedAt || null,
    source: cache.source || "github",
  };
}

async function fetchOldestCommitAuthor(fetchImpl, apiBase, repo, headers) {
  let url = `${apiBase}/repos/${repo}/commits?per_page=1`;
  let first = await fetchJson(fetchImpl, url, headers);
  let link = first.link || "";
  let guard = 0;
  while (nextLink(link) && guard < 20) {
    url = nextLink(link);
    first = await fetchJson(fetchImpl, url, headers);
    link = first.link || "";
    guard++;
  }
  const data = first.data;
  if (!Array.isArray(data) || !data.length) return "";
  const commit = data[0];
  return String((commit.author && commit.author.login) || (commit.committer && commit.committer.login) || "");
}

export async function syncContributors({ store, config: rawConfig, repo, refresh = false, now = Date.now(), fetchImpl = fetch, token, apiBase, limit } = {}) {
  if (!store) throw new Error("handoff store path is required");
  const config = normalizeContributorsConfig(rawConfig);
  const target = parseRepo(repo || config.repo);
  const api = githubApiBase({ apiBase });
  const auth = githubToken({ token });
  const headers = auth ? { Authorization: `Bearer ${auth}` } : {};
  const oldCache = readContributorsCache(store, { ...config, repo: target.full });
  const oldByLogin = new Map(((oldCache && oldCache.contributors) || []).map((item) => [String(item.login || "").toLowerCase(), item]));
  const repoData = await fetchJson(fetchImpl, `${api}/repos/${target.full}`, headers);
  const repoInfo = repoData.data || {};
  const ownerLogin = String((repoInfo.owner && repoInfo.owner.login) || target.owner);
  const existingEtag = oldCache && oldCache.etag ? oldCache.etag : "";
  let contributorsData;
  let contributorsLink = "";
  let etag = "";
  let unchanged = false;
  if (!refresh && existingEtag) {
    const res = await fetchJson(fetchImpl, `${api}/repos/${target.full}/contributors?per_page=100&anon=0`, { ...headers, "If-None-Match": existingEtag });
    if (res.status === 304) {
      unchanged = true;
      etag = existingEtag;
      contributorsData = null;
    } else {
      contributorsData = res.data;
      contributorsLink = res.link || "";
      etag = res.etag || "";
    }
  } else {
    const res = await fetchJson(fetchImpl, `${api}/repos/${target.full}/contributors?per_page=100&anon=0`, headers);
    contributorsData = res.data;
    contributorsLink = res.link || "";
    etag = res.etag || "";
  }
  if (unchanged && oldCache) {
    const updated = {
      ...oldCache,
      repo: target.full,
      repoUrl: String(repoInfo.html_url || oldCache.repoUrl || `https://github.com/${target.full}`),
      description: String(repoInfo.description || oldCache.description || ""),
      owner: ownerLogin || oldCache.owner || "",
      fetchedAt: new Date(now).toISOString(),
      etag,
    };
    writeJsonAtomic(contributorsCachePath(store), updated);
    return { cache: updated, unchanged: true };
  }
  let rawList = Array.isArray(contributorsData) ? contributorsData.slice() : [];
  let next = contributorsLink;
  let pages = 1;
  while (next && pages < MAX_CONTRIBUTOR_PAGES) {
    const res = await fetchJson(fetchImpl, next, headers);
    if (Array.isArray(res.data)) rawList = rawList.concat(res.data);
    next = nextLink(res.link);
    pages++;
  }
  const seen = new Set();
  const entries = rawList
    .filter((item) => item && item.login)
    .map((item) => ({
      login: String(item.login),
      name: String(item.login),
      htmlUrl: String(item.html_url || `https://github.com/${item.login}`),
      contributions: Number(item.contributions) || 0,
      avatarUrl: String(item.avatar_url || ""),
      type: String(item.type || ""),
    }))
    .filter((item) => {
      const id = item.login.toLowerCase();
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .sort((a, b) => b.contributions - a.contributions || a.login.localeCompare(b.login));
  entries.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  let founderLogin = config.founder || ownerLogin;
  if (!founderLogin || !entries.some((e) => e.login.toLowerCase() === founderLogin.toLowerCase())) {
    try {
      const oldest = await fetchOldestCommitAuthor(fetchImpl, api, target.full, headers);
      if (oldest && entries.some((e) => e.login.toLowerCase() === oldest.toLowerCase())) founderLogin = oldest;
    } catch {}
  }
  if (!founderLogin && entries.length) founderLogin = entries[0].login;
  const founderKey = String(founderLogin || "").toLowerCase();
  let founderEntry = entries.find((e) => e.login.toLowerCase() === founderKey) || null;
  const topLimit = Number.isInteger(Number(limit)) && Number(limit) >= 1 && Number(limit) <= 50 ? Number(limit) : config.limit;
  const topEntries = entries.slice(0, topLimit);
  const avatarTargets = new Set(topEntries.map((e) => e.login.toLowerCase()));
  if (founderEntry) avatarTargets.add(founderEntry.login.toLowerCase());
  for (const item of entries) {
    const key = item.login.toLowerCase();
    if (!avatarTargets.has(key) && item !== founderEntry) continue;
    try {
      const user = await fetchJson(fetchImpl, `${api}/users/${encodeURIComponent(item.login)}`, headers);
      if (user.data && typeof user.data === "object") {
        if (user.data.name) item.name = String(user.data.name);
        if (user.data.html_url) item.htmlUrl = String(user.data.html_url);
        if (user.data.avatar_url) item.avatarUrl = String(user.data.avatar_url);
      }
    } catch {}
  }
  if (!founderEntry && founderLogin) {
    try {
      const user = await fetchJson(fetchImpl, `${api}/users/${encodeURIComponent(founderLogin)}`, headers);
      const u = user.data || {};
      founderEntry = {
        login: String(u.login || founderLogin),
        name: String(u.name || u.login || founderLogin),
        htmlUrl: String(u.html_url || `https://github.com/${founderLogin}`),
        contributions: 0,
        rank: null,
        avatarUrl: String(u.avatar_url || ""),
        type: String(u.type || "User"),
        isFounder: true,
      };
    } catch {
      founderEntry = {
        login: founderLogin,
        name: founderLogin,
        htmlUrl: `https://github.com/${founderLogin}`,
        contributions: 0,
        rank: null,
        avatarUrl: "",
        type: "User",
        isFounder: true,
      };
    }
  }
  for (const item of entries) {
    item.isFounder = item.login.toLowerCase() === founderKey;
    const previous = oldByLogin.get(item.login.toLowerCase());
    const cachedAvatar = previous && previous.avatarFile && avatarFileExists(store, previous.avatarFile) && previous.avatarSource === item.avatarUrl ? previous.avatarFile : "";
    const needsAvatar = avatarTargets.has(item.login.toLowerCase()) || item.isFounder;
    if (!needsAvatar) {
      delete item.avatarUrl;
      continue;
    }
    if (cachedAvatar && !refresh) {
      item.avatarFile = cachedAvatar;
      item.avatarSource = item.avatarUrl;
    } else if (cachedAvatar && refresh && previous && previous.avatarSource === item.avatarUrl) {
      item.avatarFile = cachedAvatar;
      item.avatarSource = item.avatarUrl;
    } else if (item.avatarUrl) {
      try {
        const downloaded = await downloadAvatar(fetchImpl, store, item.login, item.avatarUrl, config.avatarSize);
        item.avatarFile = downloaded ? downloaded.file : "";
        item.avatarSource = item.avatarUrl;
      } catch {
        item.avatarFile = cachedAvatar || "";
        item.avatarSource = cachedAvatar ? item.avatarUrl : "";
      }
    }
    delete item.avatarUrl;
  }
  let founderOut = null;
  if (founderEntry) {
    const cachedAvatar = founderEntry.avatarFile || "";
    if (!cachedAvatar && founderEntry.avatarUrl) {
      try {
        const previous = oldByLogin.get(founderEntry.login.toLowerCase());
        const prevFile = previous && previous.avatarFile && avatarFileExists(store, previous.avatarFile) ? previous.avatarFile : "";
        if (prevFile) founderEntry.avatarFile = prevFile;
        else {
          const downloaded = await downloadAvatar(fetchImpl, store, founderEntry.login, founderEntry.avatarUrl, config.avatarSize);
          founderEntry.avatarFile = downloaded ? downloaded.file : "";
        }
      } catch {
        founderEntry.avatarFile = "";
      }
    }
    founderOut = {
      login: founderEntry.login,
      name: founderEntry.name || founderEntry.login,
      htmlUrl: founderEntry.htmlUrl || `https://github.com/${founderEntry.login}`,
      contributions: Number(founderEntry.contributions) || 0,
      rank: founderEntry.rank || null,
      avatarFile: founderEntry.avatarFile || "",
      avatarSource: founderEntry.avatarSource || founderEntry.avatarUrl || "",
    };
    if (founderEntry.isFounder) founderEntry.avatarFile = founderEntry.avatarFile || founderOut.avatarFile || "";
  }
  for (const item of entries) {
    if (item.isFounder && founderOut) {
      item.avatarFile = item.avatarFile || founderOut.avatarFile;
    }
    delete item.type;
  }
  const cache = {
    version: CACHE_VERSION,
    repo: target.full,
    repoUrl: String(repoInfo.html_url || `https://github.com/${target.full}`),
    description: oneLine(repoInfo.description || "", 240),
    owner: ownerLogin || "",
    founder: founderOut,
    contributors: entries.slice(0, Math.max(topLimit, 50)).map((item) => ({
      login: item.login,
      name: item.name || item.login,
      htmlUrl: item.htmlUrl,
      contributions: item.contributions,
      rank: item.rank,
      isFounder: Boolean(item.isFounder),
      avatarFile: item.avatarFile || "",
      avatarSource: item.avatarFile ? item.avatarSource || "" : "",
    })),
    totalContributors: entries.length,
    fetchedAt: new Date(now).toISOString(),
    etag,
    source: "github",
  };
  writeJsonAtomic(contributorsCachePath(store), cache);
  return { cache, unchanged: false };
}
