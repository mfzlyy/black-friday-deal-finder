export function groupCompareDeals(deals) {
    const groups = {};
    deals.forEach(d => {
        if (d.compareGroup) {
            if (!groups[d.compareGroup]) groups[d.compareGroup] = {
                id: d.compareGroup,
                name: d.product.split('(')[0].trim(), // Generic name
                deals: []
            };
            groups[d.compareGroup].deals.push(d);
        }
    });
    
    // Only return groups with 2+ stores
    return Object.values(groups).filter(g => g.deals.length >= 2).map(g => {
        g.deals.sort((a, b) => a.salePrice - b.salePrice);
        g.minPrice = g.deals[0].salePrice;
        g.maxPrice = g.deals[g.deals.length - 1].salePrice;
        g.spread = g.maxPrice - g.minPrice;
        return g;
    });
}
