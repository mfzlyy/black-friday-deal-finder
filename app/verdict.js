export const VERDICTS = {
    'all-time-low': { label: 'All-Time Low', color: '#0F6B43' },
    'strong-buy': { label: 'Strong Buy', color: '#1B56B8' },
    'routine': { label: 'Routine', color: '#9A5B00' },
    'inflated': { label: 'Inflated · Skip', color: '#B91C1C' }
};

export function computeDealScore(deal) {
    let score = deal.discountPct;
    if (deal.featured) score += 100;
    if (deal.verdict === 'all-time-low') score += 50;
    if (deal.verdict === 'strong-buy') score += 25;
    if (deal.verdict === 'inflated') score -= 100;
    score += 0.1 * Math.min(deal.usualPrice - deal.salePrice, 500);
    return score;
}

export function formatMoney(amount) {
    const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2
    });
    return formatter.format(amount);
}

export function formatCheckedTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' +
           d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0') + ' UTC';
}
