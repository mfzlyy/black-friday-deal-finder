import { VERDICTS, formatMoney, formatCheckedTime } from './verdict.js';
import { groupCompareDeals } from './compare.js';

const e = (tag, props = {}, children = []) => {
    const el = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
        if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => el.dataset[dk] = dv);
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else el[k] = v;
    });
    children.forEach(c => typeof c === 'string' ? el.appendChild(document.createTextNode(c)) : el.appendChild(c));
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
        main.appendChild(renderDealGrid(state.filteredDeals));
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
    return e('header', { className: 'top-bar' }, [
        e('div', { className: 'container top-bar-content' }, [
            e('div', { className: 'wordmark' }, ['Cutline']),
            e('nav', { className: 'nav-tabs' }, [
                e('a', { href: '#/', className: `nav-tab ${state.route.path === '/' ? 'active' : ''}` }, ['All Deals']),
                e('a', { href: '#/compare', className: `nav-tab ${state.route.path === '/compare' ? 'active' : ''}` }, ['Cross-Store Compare'])
            ])
        ])
    ]);
}

function renderKPIStrip(state) {
    const atlCount = state.deals.filter(d => d.verdict === 'all-time-low').length;
    return e('div', { className: 'kpi-strip' }, [
        e('div', { className: 'container kpi-content' }, [
            e('div', { className: 'kpi-item' }, [e('b', {}, [state.metadata.dealCount.toString()]), ' Verified Deals']),
            e('div', { className: 'kpi-item' }, [e('b', {}, [state.metadata.storeCount.toString()]), ' Stores']),
            e('div', { className: 'kpi-item' }, [e('b', {}, [atlCount.toString()]), ' All-Time Lows']),
            e('div', { className: 'kpi-item' }, ['Checked: ', e('b', {}, [formatCheckedTime(state.metadata.checkedAt)])])
        ])
    ]);
}

function renderFilters(state) {
    const cats = ['All', ...new Set(state.deals.map(d => d.category))];
    const stores = ['All Stores', ...new Set(state.deals.map(d => d.store))];
    
    return e('section', { className: 'filters-section' }, [
        e('div', { className: 'filter-row' }, [
            e('input', { 
                type: 'text', className: 'search-input', placeholder: 'Search products, brands...', 
                value: state.route.params.q || '',
                oninput: (ev) => updateParam('q', ev.target.value)
            }),
            e('select', { onchange: (ev) => updateParam('store', ev.target.value === 'All Stores' ? null : ev.target.value) }, 
                stores.map(s => e('option', { value: s, selected: state.route.params.store === s }, [s]))
            ),
            e('select', { onchange: (ev) => updateParam('sort', ev.target.value) }, [
                ['score', 'Best Value'], ['discount', '% Off'], ['savings', '$ Savings'], ['price-asc', 'Price: Low'], ['checked', 'Recently Checked']
            ].map(([v, l]) => e('option', { value: v, selected: (state.route.params.sort || 'score') === v }, [l])))
        ]),
        e('div', { className: 'filter-row' }, [
            e('div', { className: 'pills' }, cats.map(c => e('div', { 
                className: `pill ${ (state.route.params.cat || 'All') === c ? 'active' : '' }`,
                onclick: () => updateParam('cat', c === 'All' ? null : c)
            }, [c]))),
            e('div', { className: 'pills' }, ['All', 'All-Time Low', 'Strong Buy', 'Routine', 'Inflated'].map(v => e('div', {
                className: `pill ${ (state.route.params.verdict || 'All') === v ? 'active' : '' }`,
                onclick: () => updateParam('verdict', v === 'All' ? null : v.toLowerCase().replace(' ', '-'))
            }, [v]))),
            e('div', { className: 'pills' }, ['0', '15', '25', '40'].map(d => e('div', {
                className: `pill ${ (state.route.params.minDiscount || '0') === d ? 'active' : '' }`,
                onclick: () => updateParam('minDiscount', d === '0' ? null : d)
            }, [d + '%+ Off'])))
        ]),
        e('div', { className: 'result-meta' }, [
            e('span', {}, [`Showing ${state.filteredDeals.length} of ${state.metadata.dealCount} verified deals`]),
            Object.keys(state.route.params).length > 0 ? e('a', { href: '#/', style: { fontSize: '12px', fontWeight: '700', color: '#B91C1C' } }, ['Clear All Filters']) : e('span')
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

function renderDealGrid(deals) {
    return e('div', { className: 'deal-grid' }, deals.map(renderDealCard));
}

function renderDealCard(deal) {
    const v = VERDICTS[deal.verdict];
    return e('div', { className: 'deal-card' }, [
        e('div', { className: 'card-header' }, [
            e('div', { className: 'category-store' }, [`${deal.category} • ${deal.store}`]),
            e('div', { className: 'verdict-badge', style: { background: v.color } }, [v.label])
        ]),
        e('a', { href: `#/deal/${deal.id}` }, [
            e('h3', { className: 'product-title' }, [deal.product])
        ]),
        e('div', { className: 'price-row' }, [
            e('span', { className: 'sale-price' }, [formatMoney(deal.salePrice)]),
            e('span', { className: 'usual-price' }, [formatMoney(deal.usualPrice)]),
            e('span', { className: 'discount-pill' }, [`${deal.discountPct}% OFF`]),
            e('span', { className: 'save-label' }, [`Save ${formatMoney(deal.usualPrice - deal.salePrice)}`])
        ]),
        e('div', { className: 'evidence' }, [deal.evidence]),
        e('div', { className: 'card-footer' }, [
            e('div', { className: 'source-time' }, [
                e('div', {}, [deal.source]),
                e('div', {}, [formatCheckedTime(deal.checkedAt)])
            ]),
            e('a', { href: deal.url, target: '_blank', rel: 'noopener noreferrer', className: 'shop-link' }, [`Shop at ${deal.store} ↗`])
        ])
    ]);
}

function renderDealDetail(deal, state) {
    if (!deal) return e('div', {}, ['Deal not found']);
    const v = VERDICTS[deal.verdict];
    const savings = deal.usualPrice - deal.salePrice;
    const fillPct = (deal.salePrice / deal.usualPrice) * 100;
    
    return e('div', { className: 'detail-view' }, [
        e('a', { href: '#/', className: 'back-link' }, ['← Back to Deals']),
        e('div', { className: 'detail-card' }, [
            e('div', { className: 'category-store', style: { marginBottom: '8px' } }, [`${deal.category} • ${deal.store}`]),
            e('h1', { style: { margin: '0 0 24px 0', fontSize: '28px' } }, [deal.product]),
            e('div', { className: 'verdict-badge', style: { background: v.color, display: 'inline-block', marginBottom: '32px' } }, [v.label]),
            
            e('div', { className: 'price-row', style: { marginBottom: '8px' } }, [
                e('span', { className: 'sale-price', style: { fontSize: '48px' } }, [formatMoney(deal.salePrice)]),
                e('span', { className: 'usual-price', style: { fontSize: '24px' } }, [formatMoney(deal.usualPrice)])
            ]),
            e('div', { style: { color: 'var(--accent)', fontWeight: '800', fontSize: '18px', marginBottom: '24px' } }, [
                `Save ${formatMoney(savings)} (${deal.discountPct}% off)`
            ]),
            
            e('div', { className: 'price-bar' }, [
                e('div', { className: 'price-fill', style: { width: `${fillPct}%` } })
            ]),
            e('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: 'var(--ink-muted)' } }, [
                e('span', {}, [`SALE: ${formatMoney(deal.salePrice)}`]),
                e('span', {}, [`USUAL: ${formatMoney(deal.usualPrice)}`])
            ]),
            
            e('div', { style: { marginTop: '40px', padding: '24px', background: 'var(--bg)', borderRadius: '8px' } }, [
                e('h4', { style: { margin: '0 0 12px 0' } }, ['Honest Verdict & Evidence']),
                e('p', { style: { margin: 0, fontSize: '15px' } }, [deal.evidence]),
                deal.promoNote ? e('p', { style: { marginTop: '12px', fontWeight: '700', color: 'var(--accent)' } }, [`Note: ${deal.promoNote}`]) : e('span')
            ]),
            
            e('a', { 
                href: deal.url, target: '_blank', rel: 'noopener noreferrer',
                style: { 
                    display: 'block', textAlign: 'center', background: 'var(--ink)', color: '#FFF', 
                    padding: '16px', borderRadius: '4px', marginTop: '40px', fontWeight: '800', fontSize: '18px'
                }
            }, [`Buy Now at ${deal.store} ↗`]),
            
            e('div', { style: { marginTop: '24px', textAlign: 'center', fontSize: '12px', color: 'var(--ink-muted)' } }, [
                `Verified via ${deal.source} at ${formatCheckedTime(deal.checkedAt)}`
            ])
        ])
    ]);
}

function renderCompareView(state) {
    const groups = groupCompareDeals(state.deals);
    return e('div', { className: 'compare-view' }, [
        e('h1', {}, ['Cross-Store Price Comparison']),
        e('p', { style: { marginBottom: '32px', color: 'var(--ink-muted)' } }, [`Showing ${groups.length} product lines available at multiple retailers.`]),
        ...groups.map(group => e('div', { className: 'compare-group' }, [
            e('div', { className: 'compare-header' }, [group.name]),
            ...group.deals.map((d, i) => e('div', { className: `compare-row ${i === 0 ? 'best-price' : ''}` }, [
                e('div', { style: { flex: 1, fontWeight: '700' } }, [d.store]),
                e('div', { style: { flex: 1, fontFamily: 'var(--font-mono)' } }, [formatMoney(d.salePrice)]),
                e('div', { style: { flex: 1, textAlign: 'right' } }, [
                    i === 0 ? e('span', { style: { color: 'var(--v-all-time)', fontWeight: '800', fontSize: '12px' } }, ['BEST PRICE']) : 
                    e('span', { style: { color: 'var(--ink-muted)', fontSize: '12px' } }, [`+${formatMoney(d.salePrice - group.minPrice)}`])
                ]),
                e('a', { href: d.url, target: '_blank', rel: 'noopener noreferrer', style: { marginLeft: '20px', fontSize: '13px', fontWeight: '700' } }, ['Shop ↗'])
            ]))
        ]))
    ]);
}
