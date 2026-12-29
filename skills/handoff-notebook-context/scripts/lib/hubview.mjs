// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:35 | Tipo: melhoria | Motivo: Renderizar Map impact e Onboarding/states no agregador (v0.3.7) | Antes: 15 paginas | Depois: 17 paginas com map.html e onboarding.html
// @hist 28-12-2026 11:10 criação — Motivo: Hub global entre projetos (v1.1.0) (Antes: somente views por projeto → Depois: agregador das 9 paginas HTML do hub global) · 28-12-2026 11:44 melhoria — Motivo: Hub em ingles simples com pagina Help (v1.2.0) (Antes: 9 paginas → Depois: 10 paginas incluindo help.html) · 28-12-2026 13:31 melhoria — Motivo: Hub interativo artesanal (v1.3.0) (Antes: 10 paginas → Depois: 11 paginas incluindo project.html) · 29-12-2026 16:45 melhoria — Motivo: Renderizar Session lens no agregador do hub (v0.3.2) (Antes: 11 paginas → Depois: 12 paginas com session.html) · 29-12-2026 17:35 melhoria — Motivo: Renderizar Brief pre-edicao no agregador (v0.3.4) (Antes: 12 paginas → Depois: 13 paginas com brief.html) · 29-12-2026 17:55 melhoria — Motivo: Renderizar Inbox e Settings no agregador do hub (v0.3.5) (Antes: 13 paginas → Depois: 15 paginas com inbox.html e settings.html)

// Global hub HTML views aggregator.

import { renderIndexPage, renderSearchPage, renderTimelinePage } from "./hub/pages-core.mjs";
import { renderDecisionsPage, renderDigestPage, renderRelationsPage } from "./hub/pages-insight.mjs";
import { renderArchivePage, renderClaimsPage, renderHealthPage } from "./hub/pages-ops.mjs";
import { renderHelpPage } from "./hub/pages-help.mjs";
import { renderProjectPage } from "./hub/pages-project.mjs";
import { renderSessionPage } from "./hub/pages-session.mjs";
import { renderBriefPage } from "./hub/pages-brief.mjs";
import { renderInboxPage } from "./hub/pages-inbox.mjs";
import { renderSettingsPage } from "./hub/pages-settings.mjs";
import { renderMapPage } from "./hub/pages-map.mjs";
import { renderOnboardingPage } from "./hub/pages-onboarding.mjs";

export { renderIndexPage, renderSearchPage, renderTimelinePage } from "./hub/pages-core.mjs";
export { renderDecisionsPage, renderDigestPage, renderRelationsPage } from "./hub/pages-insight.mjs";
export { renderArchivePage, renderClaimsPage, renderHealthPage } from "./hub/pages-ops.mjs";
export { renderHelpPage } from "./hub/pages-help.mjs";
export { renderProjectPage } from "./hub/pages-project.mjs";
export { renderSessionPage } from "./hub/pages-session.mjs";
export { renderBriefPage } from "./hub/pages-brief.mjs";
export { renderInboxPage } from "./hub/pages-inbox.mjs";
export { renderSettingsPage } from "./hub/pages-settings.mjs";
export { renderMapPage } from "./hub/pages-map.mjs";
export { renderOnboardingPage } from "./hub/pages-onboarding.mjs";

export function renderHubPages(globalLedger, { now = globalLedger.now || Date.now() } = {}) {
  const opts = { now };
  return {
    "index.html": renderIndexPage(globalLedger, opts),
    "project.html": renderProjectPage(globalLedger, opts),
    "session.html": renderSessionPage(globalLedger, opts),
    "brief.html": renderBriefPage(globalLedger, opts),
    "inbox.html": renderInboxPage(globalLedger, opts),
    "settings.html": renderSettingsPage(globalLedger, opts),
    "map.html": renderMapPage(globalLedger, opts),
    "onboarding.html": renderOnboardingPage(globalLedger, opts),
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
