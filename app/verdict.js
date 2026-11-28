export const VERDICTS = {
    'all-time-low': { label: 'All-Time Low', color: '#0F6B43' },
    'strong-buy': { label: 'Strong Buy', color: '#1B56B8' },
    'routine': { label: 'Routine', color: '#9A5B00' },
    'inflated': { label: 'Inflated/Skip', color: '#B91C1C' }
};

export function computeDealScore(deal) {
    let score = deal.discountPct;
    if (deal.verdict === 'all-time-low') score += 50;
    if (deal.verdict === 'strong-buy') score += 25;
    if (deal.verdict === 'inflated') score -= 100;
    return score;
}

export function formatMoney(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export function formatCheckedTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' +
           d.getUTCHours().toString().padStart(2, '0') + ':' + d.getUTCMinutes().toString().padStart(2, '0') + ' UTC';
}
