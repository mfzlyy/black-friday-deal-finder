import { VERDICTS, formatMoney, formatCheckedTime } from './verdict.js';
import { groupCompareDeals } from './compare.js';

const e = (tag, props = {}, children = []) => {
    const el = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
        if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => el.dataset[dk] = dv);
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on')) el.addEventListener(k.substring(2).toLowerCase(), v);
        else el[k] = v;
    });
    children.filter(c => c !== null && c !== undefined && c !== false).forEach(c => typeof c === 'string' ? el.appendChild(document.createTextNode(c)) : el.appendChild(c));
    return el;
};

export function renderApp(container, state) {
    container.innerHTML = '';
    const { path, params } = state.route;
    
    container.appendChild(renderTopBar(state));
    container.appendChild(renderKPIStrip(state));
    
    const main = e('main', { className: 'container' });
    
    if (path === '/') {
        main.appendChild(renderFilters(state));
        const compareMap = Object.fromEntries(groupCompareDeals(state.deals).map(g => [g.id, g.deals.length]));
        main.appendChild(renderDealGrid(state.filteredDeals, compareMap));
    } else if (path === '/compare') {
        main.appendChild(renderCompareView(state));
    } else if (path.startsWith('/deal/')) {
        const id = path.split('/')[2];
        const deal = state.deals.find(d => d.id === id);
        main.appendChild(renderDealDetail(deal, state));
    }
    
    container.appendChild(main);
}

function renderTopBar(state) {
    const compareCount = groupCompareDeals(state.deals).length;
    return e('header', { className: 'top-bar' }, [
        e('div', { className: 'container top-bar-content' }, [
            e('div', { className: 'wordmark' }, ['CUTLINE', e('span', { style: { fontWeight: '400', fontSize: '10px', marginLeft: '8px' } }, ['BLACK FRIDAY PRICE AUDIT'])]),
            e('nav', { className: 'nav-tabs' }, [
                e('a', { href: '#/', className: `nav-tab ${state.route.path === '/' ? 'active' : ''}` }, ['All Deals']),
                e('a', { href: '#/compare', className: `nav-tab ${state.route.path === '/compare' ? 'active' : ''}` }, [`Compare Stores (${compareCount})`]),
                e('a', { href: '#/?verdict=inflated', className: `nav-tab ${state.route.params.verdict === 'inflated' ? 'active' : ''}` }, ['Flagged Inflated (5)'])
            ])
        ])
    ]);
}

function renderKPIStrip(state) {
    return e('div', { className: 'kpi-strip' }, [
        e('div', { className: 'container kpi-content' }, [
            e('div', {}, [`${state.deals.length} VERIFIED DEALS`]),
            e('div', {}, ['10 STORES']),
            e('div', {}, [`${state.deals.filter(d => d.verdict === 'all-time-low').length} ALL-TIME LOWS`]),
            e('div', {}, ['5 INFLATED FLAGGED']),
            e('div', {}, ['4 COMPARE GROUPS']),
            e('div', { className: 'kpi-last' }, [`CHECKED NOV 28, 13:05 UTC`])
        ])
    ]);
}

function renderFilters(state) {
    const cats = ['All', ...new Set(state.deals.map(d => d.category))];
    
    return e('section', { className: 'filters-section' }, [
        e('div', { className: 'filter-row' }, [
            e('input', { 
                type: 'text', className: 'search-input', placeholder: 'Search products, brands, stores, codes...', 
                value: state.route.params.q || '',
                onInput: (ev) => updateParam('q', ev.target.value)
            }),
            e('select', { onInput: (ev) => updateParam('store', ev.target.value) }, 
                ['', ...new Set(state.deals.map(d => d.store))].map(s => e('option', { value: s, selected: state.route.params.store === s }, [s || 'All Stores']))
            ),
            e('select', { onInput: (ev) => updateParam('verdict', ev.target.value) }, 
                [['', 'All Verdicts'], ['all-time-low', 'All-Time Low'], ['strong-buy', 'Strong Buy'], ['routine', 'Routine'], ['inflated', 'Inflated · Skip']].map(([v, l]) => e('option', { value: v, selected: state.route.params.verdict === v }, [l]))
            ),
            e('select', { onInput: (ev) => updateParam('minDiscount', ev.target.value) }, 
                ['0', '15', '25', '40'].map(d => e('option', { value: d, selected: (state.route.params.minDiscount || '0') === d }, [d + '%+ Off']))
            ),
            e('select', { onInput: (ev) => updateParam('sort', ev.target.value) }, 
                [['score', 'Score'], ['discount', '% Off'], ['savings', '$ Savings'], ['price-asc', 'Price: Low'], ['checked', 'Recently Checked']]
                .map(([v, l]) => e('option', { value: v, selected: (state.route.params.sort || 'score') === v }, [l]))
            )
        ]),
        e('div', { className: 'filter-pills-row' }, [
            e('div', { className: 'pills' }, cats.map(c => e('div', { 
                className: `pill ${ (state.route.params.cat || 'All') === c ? 'active' : '' }`,
                onClick: () => updateParam('cat', c === 'All' ? null : c)
            }, [c]))),
            e('div', { className: 'result-meta' }, [
                `Showing ${state.filteredDeals.length} of ${state.deals.length} deals`,
                Object.keys(state.route.params).length > 0 ? e('a', { href: '#/', style: { color: 'var(--accent)', marginLeft: '16px' } }, ['Clear Filters']) : null
            ])
        ])
    ]);
}

function updateParam(key, val) {
    const hash = window.location.hash || '#/';
    const [path, query] = hash.slice(1).split('?');
    const params = new URLSearchParams(query || '');
    if (!val) params.delete(key);
    else params.set(key, val);
    window.location.hash = `#${path}?${params.toString()}`;
}

function renderDealGrid(deals, compareMap) {
    return e('div', { className: 'deal-grid' }, deals.map(d => renderDealCard(d, compareMap)));
}

function renderDealCard(deal, compareMap) {
    const v = VERDICTS[deal.verdict];
    const widthPct = Math.max(12, Math.min(96, Math.round((deal.salePrice / deal.usualPrice) * 100)));
    
    const metaChips = [];
    if (deal.promoCode) metaChips.push(e('span', { className: 'code-chip' }, [`Code: ${deal.promoCode}`]));
    if (compareMap && compareMap[deal.compareGroup] >= 2) metaChips.push(e('a', { href: '#/compare', className: 'compare-chip' }, [`${compareMap[deal.compareGroup]} stores compared →`]));
    const chipsRow = metaChips.length > 0 ? e('div', { className: 'meta-chips' }, metaChips) : null;
    
    return e('div', { className: `deal-card verdict-${deal.verdict}` }, [
        e('div', { className: 'card-header' }, [
            e('div', { className: 'category-store' }, [`${deal.category} · ${deal.store}`]),
            e('div', { className: 'verdict-badge', style: { background: v.color } }, [v.label])
        ]),
        e('a', { href: `#/deal/${deal.id}` }, [e('h3', { className: 'product-title' }, [deal.product])]),
        chipsRow,
        e('div', { className: 'price-row' }, [
            e('span', { className: 'sale-price' }, [formatMoney(deal.salePrice)]),
            e('span', { className: 'usual-price' }, [formatMoney(deal.usualPrice)]),
            e('span', { className: 'discount-pill' }, [`${deal.discountPct}% OFF`]),
            e('span', { className: 'save-label' }, [`Save ${formatMoney(deal.usualPrice - deal.salePrice)}`])
        ]),
        e('div', { className: 'mini-price-bar', style: { width: '100%', height: '4px', background: '#E4E0D8', borderRadius: '4px', marginBottom: '8px' } }, [
            e('div', { style: { width: `${widthPct}%`, height: '100%', background: v.color, borderRadius: '4px' } })
        ]),
        e('div', { className: 'evidence' }, [deal.evidence]),
        e('div', { className: 'card-footer' }, [
            e('div', { className: 'source-time' }, [`${deal.source} · ${formatCheckedTime(deal.checkedAt)}`]),
            e('a', { href: deal.url, target: '_blank', rel: 'noopener noreferrer', className: 'shop-link' }, ['Shop ↗'])
        ])
    ]);
}

function renderDealDetail(deal, state) {
    if (!deal) return e('div', {}, ['Deal not found']);
    const v = VERDICTS[deal.verdict];
    const widthPct = Math.max(12, Math.min(96, Math.round((deal.salePrice / deal.usualPrice) * 100)));
    
    const myGroup = groupCompareDeals(state.deals).find(g => g.id === deal.compareGroup);
    
    return e('div', { className: 'detail-view' }, [
        e('a', { href: '#/', className: 'back-link' }, ['← Back to Deals']),
        e('div', { className: 'detail-card' }, [
            e('div', { className: 'category-store' }, [`${deal.category} · ${deal.store}`]),
            e('h1', { style: { margin: '8px 0' } }, [deal.product]),
            e('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' } }, [
                e('div', { className: 'verdict-badge', style: { background: v.color, display: 'inline-block' } }, [v.label]),
                deal.promoCode ? e('span', { className: 'code-chip' }, [`Code: ${deal.promoCode}`]) : null
            ]),
            e('div', { className: 'price-row' }, [
                e('span', { style: { fontSize: '32px', fontWeight: '800', fontFamily: 'var(--font-mono)' } }, [formatMoney(deal.salePrice)]),
                e('span', { className: 'usual-price', style: { marginLeft: '8px' } }, [formatMoney(deal.usualPrice)]),
                e('span', { className: 'discount-pill', style: { padding: '2px 6px', fontSize: '13px' } }, [`${deal.discountPct}% OFF`]),
                e('span', { className: 'save-label', style: { marginLeft: '8px' } }, [`Save ${formatMoney(deal.usualPrice - deal.salePrice)}`])
            ]),
            e('div', { style: { width: '100%', height: '8px', background: '#E4E0D8', borderRadius: '4px', marginBottom: '16px' } }, [
                e('div', { style: { width: `${widthPct}%`, height: '100%', background: v.color, borderRadius: '4px' } })
            ]),
            e('div', { className: 'verdict-box', style: { padding: '16px', background: '#F9FAFB', border: '1px solid #E5E7EB', marginBottom: '24px' } }, [
                e('h4', { style: { margin: '0 0 8px 0' } }, ['Honest Verdict & Evidence']),
                deal.evidence
            ]),
            e('div', { className: 'action-row' }, [
                e('a', { 
                    href: deal.url, target: '_blank', rel: 'noopener noreferrer',
                    className: 'shop-cta'
                }, [`Shop at ${deal.store} ↗`]),
                e('span', { style: { color: 'var(--ink-muted)' } }, [`Verified via ${deal.source} · ${formatCheckedTime(deal.checkedAt)}`])
            ])
        ]),
        myGroup && myGroup.deals.length >= 2 ? e('div', { className: 'compare-table' }, [
            e('h3', { className: 'compare-header' }, [`Cross-Store Price Check (${myGroup.deals.length} retailers · Save up to ${formatMoney(myGroup.spread)})`]),
            ...myGroup.deals.map(d => e('div', { className: `compare-row ${d.salePrice === myGroup.minPrice ? 'best-price' : ''}` }, [
                e('a', { href: `#/deal/${d.id}` }, [d.product]),
                e('span', {}, [d.store]),
                e('span', { style: { fontFamily: 'var(--font-mono)' } }, [formatMoney(d.salePrice)]),
                e('span', {}, [`${d.discountPct}%`]),
                d.salePrice === myGroup.minPrice ? e('span', { className: 'best-price-pill' }, ['BEST PRICE']) : e('span', {}, [`+${formatMoney(d.salePrice - myGroup.minPrice)}`])
            ]))
        ]) : null
    ]);
}

function renderCompareView(state) {
    const groups = groupCompareDeals(state.deals);
    return e('div', { className: 'compare-grid' }, groups.map(group => e('div', { className: 'compare-group' }, [
        e('div', { className: 'compare-header' }, [group.name]),
        ...group.deals.map(d => e('div', { className: 'compare-row' }, [
            e('div', {}, [d.store]),
            e('div', { style: { fontFamily: 'var(--font-mono)' } }, [formatMoney(d.salePrice)]),
            e('a', { href: d.url, target: '_blank' }, ['Shop ↗'])
        ]))
    ])));
}
