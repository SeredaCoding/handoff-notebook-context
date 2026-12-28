// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: paginas index (portfolio/visao do dia), timeline e busca global
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples para leigos (v1.2.0) | Antes: textos tecnicos em portugues | Depois: Home orientada a tarefas, History e Search em ingles simples com chips, resumo e impressao
// @data 28-12-2026 12:07 | Tipo: correcao | Motivo: Evitar links quebrados para projetos sem paginas geradas | Antes: cartao sempre apontava para views/index.html | Depois: cartao mostra Notebook not ready e nao cria links quebrados
// @data 28-12-2026 13:31 | Tipo: melhoria | Motivo: Hub interativo artesanal (v1.3.0) | Antes: paginas grandes em um unico modulo | Depois: reexporta pages-home, pages-timeline e pages-search

// Compatibility aggregator for the core hub pages.

export { renderIndexPage } from "./pages-home.mjs";
export { renderTimelinePage } from "./pages-timeline.mjs";
export { renderSearchPage } from "./pages-search.mjs";
