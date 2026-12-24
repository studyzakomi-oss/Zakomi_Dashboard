/* رسوم الواجهة، كلها SVG داخل التطبيق */
const ICONS = {
  today: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
  prayer: 'M4 20V11a8 8 0 0 1 16 0v9M4 20h16M9 20v-5a3 3 0 0 1 6 0v5M12 3V1',
  adhkar: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M6 9a2 2 0 1 0 .01 0M18 9a2 2 0 1 0 .01 0M5 15a2 2 0 1 0 .01 0M19 15a2 2 0 1 0 .01 0M9 19a2 2 0 1 0 .01 0M15 19a2 2 0 1 0 .01 0',
  quran: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  habits: 'M5 12l4 4 10-10',
  study: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  content: 'M4 6h12v12H4zM16 10l5-3v10l-5-3',
  tasks: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  dev: 'M4 19c8 0 12-5 16-13M20 6h-5M20 6v5',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01',
  events: 'M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21zM12 7.500v2.500h2',
  exam: 'M6 3h9l4 4v14H6zM9 12l2 2 4-4M9 18h6',
  reviews: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
  track: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};
export const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

/* رسوم العناصر بدرجات الكحلي والأبيض وحدها */
const ART = {
  star: '<path d="M32 8l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 26l17-2z" fill="#fff"/>',
  dawn: '<circle cx="32" cy="36" r="13" fill="#fff"/><path d="M32 12v6M12 20l5 5M52 20l-5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M4 40h56v14H4z" fill="#001f55"/><path d="M4 40q14-7 28 0t28 0v5H4z" fill="#b9c6e6"/>',
  quran: '<path d="M32 18C24 12 14 12 7 15v30c7-3 17-3 25 3 8-6 18-6 25-3V15c-7-3-17-3-25 3z" fill="#fff"/><path d="M32 18v30" stroke="#b9c6e6" stroke-width="3"/><path d="M13 24q7-2 13 1M13 31q7-2 13 1M38 25q6-3 13-1M38 32q6-3 13-1" stroke="#b9c6e6" stroke-width="2.5" fill="none"/>',
  sleep: '<path d="M40 10a21 21 0 1 0 13 30A18 18 0 0 1 40 10z" fill="#fff"/><circle cx="49" cy="17" r="2.5" fill="#fff"/><circle cx="55" cy="28" r="2" fill="#fff"/>',
  gym: '<path d="M16 29h32v6H16z" fill="#fff"/><path d="M11 18h8v28h-8zM45 18h8v28h-8z" fill="#fff"/><path d="M5 24h6v16H5zM53 24h6v16h-6z" fill="#001f55"/>',
  water: '<path d="M17 10h30l-4 46H21z" fill="#fff" opacity=".5"/><path d="M19 27q6-4 13 0t13 0l-2.500 26h-21z" fill="#fff"/>',
  food: '<path d="M32 14c10-8 23 0 20 16-2 13-10 24-20 21-10 3-18-8-20-21-3-16 10-24 20-16z" fill="#b9c6e6"/><path d="M32 15c0-6 4-9 9-10-1 6-4 9-9 10z" fill="#fff"/>',
  study: '<path d="M12 44h40v10H12z" fill="#fff"/><path d="M8 33h42v10H8z" fill="#fff"/><path d="M14 22h40v10H14z" fill="#b9c6e6"/><path d="M20 22v10M44 33v10M20 44v10" stroke="#001f55" stroke-width="3"/>',
  code: '<rect x="6" y="12" width="52" height="38" rx="5" fill="#001f55"/><path d="M18 24l-7 7 7 7M46 24l7 7-7 7M36 21l-8 20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  phone: '<rect x="19" y="7" width="26" height="50" rx="6" fill="#001f55"/><rect x="23" y="13" width="18" height="34" rx="2" fill="#b9c6e6"/><path d="M12 52L52 12" stroke="#b9c6e6" stroke-width="5" stroke-linecap="round"/>',
  plan: '<rect x="14" y="11" width="36" height="46" rx="4" fill="#fff"/><rect x="24" y="7" width="16" height="9" rx="3" fill="#b9c6e6"/><path d="M20 26l3 3 5-6M20 38l3 3 5-6" stroke="#3a4f8f" stroke-width="3" fill="none"/><path d="M32 27h12M32 39h12M22 49h22" stroke="#b9c6e6" stroke-width="3"/>',
  film: '<path d="M8 26h48v28H8z" fill="#001f55"/><path d="M8 24l46-13 2 9-46 13z" fill="#fff"/><path d="M17 21l7 7M29 18l7 7M41 15l7 7" stroke="#001f55" stroke-width="5"/><path d="M27 34l13 7-13 7z" fill="#fff"/>',
  sunnah: '<path d="M10 54V32a22 22 0 0 1 44 0v22z" fill="#fff"/><path d="M22 54V38a10 10 0 0 1 20 0v16z" fill="#001f55"/><circle cx="32" cy="8" r="4" fill="#fff"/>',
  beads: '<g fill="#fff"><circle cx="32" cy="10" r="6"/><circle cx="17" cy="16" r="5"/><circle cx="47" cy="16" r="5"/><circle cx="10" cy="29" r="5"/><circle cx="54" cy="29" r="5"/><circle cx="16" cy="42" r="5"/><circle cx="48" cy="42" r="5"/><circle cx="32" cy="47" r="5"/></g><path d="M32 50v10" stroke="#fff" stroke-width="5"/>',
  teeth: '<path d="M6 42h34v7H6z" fill="#fff"/><path d="M38 40h20v10H38z" fill="#b9c6e6"/><path d="M8 26h18v16H8z" fill="#fff"/><path d="M13 26v16M19 26v16" stroke="#3a4f8f" stroke-width="2"/>',
  shower: '<path d="M16 26a16 12 0 0 1 32 0z" fill="#fff"/><path d="M32 14V6" stroke="#fff" stroke-width="5"/><path d="M20 33v6M32 33v6M44 33v6M26 44v7M38 44v7" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  walk: '<path d="M8 22c8 2 10 8 18 8l6-8 24 18v8H8z" fill="#fff"/><path d="M8 48h48v6H8z" fill="#b9c6e6"/><path d="M34 25l-5 6M40 30l-5 6" stroke="#3a4f8f" stroke-width="3"/>',
  keys: '<rect x="5" y="18" width="54" height="30" rx="5" fill="#fff"/><g fill="#3a4f8f"><path d="M11 24h7v6h-7zM22 24h7v6h-7zM33 24h7v6h-7zM44 24h9v6h-9zM11 33h7v6h-7zM22 33h18v6H22zM44 33h9v6h-9z"/></g>',
  calm: '<circle cx="32" cy="15" r="8" fill="#fff"/><path d="M32 25c-10 0-12 10-13 18l-12 6c4 7 46 7 50 0l-12-6c-1-8-3-18-13-18z" fill="#fff"/>',
};
export const ART_KEYS = Object.keys(ART);
export const art = k => Object.hasOwn(ART, k) ? ART[k] : ART.star;

export const face = i => `<svg class="fc" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 10v.01M15 10v.01M8 ${[17, 16.5, 15.5, 14.5, 14][i]}Q12 ${[11.5, 13.5, 15.5, 17.5, 20][i]} 16 ${[17, 16.5, 15.5, 14.5, 14][i]}"/></svg>`;

