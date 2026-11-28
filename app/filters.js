import { computeDealScore } from './verdict.js';

export function parseHash() {
    const hash = window.location.hash || '#/';
    const [path, query] = hash.slice(1).split('?');
    const params = new URLSearchParams(query || '');
    return {
        path: path || '/',
        params: Object.fromEntries(params.entries())
    };
}

export function filterDeals(deals, params) {
    let filtered = deals.map((d, i) => ({ ...d, originalIndex: i }));
    
    if (params.q) {
        const q = params.q.toLowerCase();
        filtered = filtered.filter(d => 
            d.product.toLowerCase().includes(q) || 
            d.brand.toLowerCase().includes(q) ||
            d.store.toLowerCase().includes(q) ||
            d.category.toLowerCase().includes(q) ||
            d.evidence.toLowerCase().includes(q) ||
            (d.promoCode || '').toLowerCase().includes(q)
        );
    }
    
    if (params.cat) {
        filtered = filtered.filter(d => d.category === params.cat);
    }
    
    if (params.store) {
        filtered = filtered.filter(d => d.store === params.store);
    }
    
    if (params.minDiscount) {
        const min = parseInt(params.minDiscount);
        filtered = filtered.filter(d => d.discountPct >= min);
    }
    
    if (params.verdict) {
        filtered = filtered.filter(d => d.verdict === params.verdict);
    }
    
    // Sorting
    const sort = params.sort || 'score';
    filtered.sort((a, b) => {
        if (sort === 'score') return computeDealScore(b) - computeDealScore(a);
        if (sort === 'discount') return b.discountPct - a.discountPct;
        if (sort === 'savings') return (b.usualPrice - b.salePrice) - (a.usualPrice - a.salePrice);
        if (sort === 'price-asc') return a.salePrice - b.salePrice;
        if (sort === 'checked') return new Date(b.checkedAt) - new Date(a.checkedAt) || a.originalIndex - b.originalIndex;
        return a.originalIndex - b.originalIndex;
    });
    
    return filtered;
}
