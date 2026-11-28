import { parseHash, filterDeals } from './filters.js';
import { renderApp } from './render.js';

let METADATA, DEALS;
const state = {
    metadata: null,
    deals: [],
    filteredDeals: [],
    route: { path: '/', params: {} }
};

async function init() {
    const data = await import('./data.js');
    METADATA = data.METADATA;
    DEALS = data.DEALS;
    state.metadata = METADATA;
    state.deals = DEALS;
    update();
}

function update() {
    if (!state.metadata) return;
    state.route = parseHash();
    state.filteredDeals = filterDeals(state.deals, state.route.params);
    renderApp(document.getElementById('app'), state);
}

window.addEventListener('hashchange', update);
window.addEventListener('load', init);
