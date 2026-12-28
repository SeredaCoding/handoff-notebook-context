// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: somente views por projeto | Depois: agregador das 9 paginas HTML do hub global
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples com pagina Help (v1.2.0) | Antes: 9 paginas | Depois: 10 paginas incluindo help.html
// @data 28-12-2026 13:31 | Tipo: melhoria | Motivo: Hub interativo artesanal (v1.3.0) | Antes: 10 paginas | Depois: 11 paginas incluindo project.html

// Global hub HTML views aggregator.

import { renderIndexPage, renderSearchPage, renderTimelinePage } from "./hub/pages-core.mjs";
import { renderDecisionsPage, renderDigestPage, renderRelationsPage } from "./hub/pages-insight.mjs";
import { renderArchivePage, renderClaimsPage, renderHealthPage } from "./hub/pages-ops.mjs";
import { renderHelpPage } from "./hub/pages-help.mjs";
import { renderProjectPage } from "./hub/pages-project.mjs";

export { renderIndexPage, renderSearchPage, renderTimelinePage } from "./hub/pages-core.mjs";
export { renderDecisionsPage, renderDigestPage, renderRelationsPage } from "./hub/pages-insight.mjs";
export { renderArchivePage, renderClaimsPage, renderHealthPage } from "./hub/pages-ops.mjs";
export { renderHelpPage } from "./hub/pages-help.mjs";
export { renderProjectPage } from "./hub/pages-project.mjs";

export function renderHubPages(globalLedger, { now = globalLedger.now || Date.now() } = {}) {
  const opts = { now };
  return {
    "index.html": renderIndexPage(globalLedger, opts),
    "project.html": renderProjectPage(globalLedger, opts),
    "timeline.html": renderTimelinePage(globalLedger, opts),
    "search.html": renderSearchPage(globalLedger, opts),
    "relations.html": renderRelationsPage(globalLedger, opts),
    "decisions.html": renderDecisionsPage(globalLedger, opts),
    "digest.html": renderDigestPage(globalLedger, opts),
    "claims.html": renderClaimsPage(globalLedger, opts),
    "health.html": renderHealthPage(globalLedger, opts),
    "archive.html": renderArchivePage(globalLedger, opts),
    "help.html": renderHelpPage(globalLedger, opts),
  };
}
