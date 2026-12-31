// Hand-drawn icons: one ink line, a loose dab of colour. No emoji.
const ink = body => `<svg class="doodle" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#4b2e22" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const dab = (d, c) => `<path d="${d}" fill="${c}" stroke="none" transform="translate(1.5 1.2)"/><path d="${d}"/>`;
const jar = c => dab('M9 11c-3 3-3 13 0 16 4 2 10 2 14 0 3-3 3-13 0-16z', c) + '<path d="M10 7q6-2 12 0l-.5 4q-5 1.5-11 0zM12 17q4 2 8 0"/>';

export const ICONS = {
  // breads
  pandesal: ink(dab('M3 20C3 13 9 9 16 9s13 4 13 11c0 5-6 6-13 6S3 25 3 20z', '#e5a85c') + '<path d="M10 14q6 3 12 0"/>'),
  pandecoco: ink(dab('M4 21C4 12 9 7 16 7s12 5 12 14c0 6-24 6-24 0z', '#d08d45') + dab('M12 11q4-3 8 0 1 4-4 4t-4-4z', '#fbecc4')),
  spanish: ink(dab('M5 14q11-5 22 0 4 5 0 9-11 5-22 0-4-4 0-9z', '#eab96a') + '<path d="M11 12q-3 7 1 13M19 12q-3 7 1 13"/>'),
  ensaymada: ink(dab('M4 22c-1-9 5-15 12-15s13 6 12 15c-2 5-22 5-24 0z', '#f4cc76') + '<path d="M16 16c3 0 3 4 0 4-5 0-5-7 0-8 7-1 10 6 6 10M10 10l1 1M22 11l1-1M15 8v1"/>'),
  malunggay: ink(dab('M3 20C3 13 9 9 16 9s13 4 13 11c0 5-6 6-13 6S3 25 3 20z', '#e5a85c') + dab('M9 15q3-4 5 0-3 3-5 0zM18 14q3-4 5 0-3 3-5 0z', '#6faf63')),
  kalihim: ink(dab('M4 10h24v17H4z', '#e5a85c') + dab('M9 15h14v7H9z', '#d0453a')),
  ubecheese: ink(dab('M3 20C3 13 9 9 16 9s13 4 13 11c0 5-6 6-13 6S3 25 3 20z', '#a97cc4') + dab('M11 13q5-4 10 0-5 4-10 0z', '#ffd24d')),
  eggpie: ink(dab('M3 13h26l-5 13H8z', '#e5a85c') + dab('M3 13c0-6 26-6 26 0s-26 6-26 0z', '#c97b2a')),
  // ingredients
  dahon: ink(dab('M7 25C5 12 14 6 26 6c0 13-7 21-19 19z', '#6faf63') + '<path d="M5 28 21 11"/>'),
  ube: ink(dab('M5 22C3 14 12 6 22 7c8 2 6 12-1 17s-14 4-16-2z', '#8e62a8') + '<path d="M12 15l2 2M19 13l1 2M15 21h2"/>'),
  egg: ink(dab('M16 4c6 0 10 10 10 16a10 9 0 0 1-20 0C6 14 10 4 16 4z', '#fff3dc')),
  flour: ink(dab('M9 9l-3 18q10 3 20 0L23 9z', '#f3e7cc') + '<path d="M9 9l2-4 5 3 5-3 2 4M16 24v-9m0 3-3-3m3 6-3-3m3 0 3-3m-3 6 3-3"/>'),
  yeast: ink(jar('#e9cf9a')),
  sugar: ink(jar('#ffffff')),
  butter: ink(dab('M3 17l8-6h18v9l-8 6H3z', '#ffdf6e') + '<path d="M3 17h18v9M21 17l8-6"/>'),
  coconut: ink(dab('M4 14c0 19 24 19 24 0z', '#9a6b43') + dab('M4 14c0-6 24-6 24 0s-24 6-24 0z', '#fffdf4')),
  cheese: ink(dab('M3 20 25 8l4 9v9H3z', '#ffd24d') + '<path d="M3 20h26"/><circle cx="11" cy="23" r="1.3"/><circle cx="21" cy="16" r="1.6"/>'),
  // things
  coin: ink(dab('M16 4c8 0 12 6 12 12s-5 12-12 12S4 23 4 16 9 4 16 4z', '#ffd45c') + '<path d="M13 23V9h4c6 0 6 8 0 8h-4M10 11.5h12M10 14.500h12"/>'),
  notebook: ink(dab('M8 4h18v24H8z', '#e8705a') + '<path d="M12 4v24M5 8h5M5 14h5M5 20h5M5 25h5"/>' + dab('M16 9h7v5h-7z', '#fff6dc')),
  halaman: ink(dab('M10 20h12l-2 9h-8z', '#d9825c') + dab('M16 19C6 18 6 9 7 7c7 1 9 6 9 12z', '#8cc672') + dab('M16 19c0-9 4-13 10-14 1 7-2 13-10 14z', '#6faf63')),
  table: ink(dab('M5 11q11-4 22 0-11 4-22 0z', '#c99058') + '<path d="M16 13v13M10 27h12M3 17v11M3 22h5v6M29 17v11M29 22h-5v6"/>'),
  bangko: ink(dab('M3 14h26v5H3z', '#dcc06a') + '<path d="M6 19v9M26 19v9M3 16.500h26"/>'),
  rug: ink(dab('M5 9h22v15H5z', '#e6bd70') + '<path d="M5 14h22M5 19h22M8 24v4M16 24v4M24 24v4M8 5v4M16 5v4M24 5v4"/>'),
  shelf: ink('<path d="M3 24h26M6 24v4M26 24v4"/>' + dab('M5 12h9v12H5z', '#f0b05c') + dab('M18 9h9v15h-9z', '#a9d6c4')),
  fan: ink(dab('M16 4c11 0 11 18 0 18S5 4 16 4z', '#bfe0e6') + '<path d="M16 13l-5-4M16 13l6-2M16 13l-1 7M16 22v5M9 28h14"/>'),
  banderitas: ink('<path d="M2 8q14 9 28 0"/>' + dab('M5 10l4 9 3-7z', '#e8705a') + dab('M13 13l3 10 4-10z', '#ffd45c') + dab('M22 12l3 8 3-10z', '#7cb4d6')),
  parol: ink(dab('M16 2l4 9 9 1-7 6 3 10-9-6-9 6 3-10-7-6 9-1z', '#ffd45c')),
  radio: ink(dab('M4 12h24v15H4z', '#c9805a') + '<path d="M8 12 23 4M18 17h6M18 21h6"/><circle cx="11" cy="20" r="4"/>'),
  muning: ink(dab('M6 27c-2-9 1-12 1-21l6 5q3-1 6 0l6-5c0 9 3 12 1 21q-10 3-20 0z', '#f5ae62') + '<path d="M12 17v1M20 17v1M14 22q2 2 4 0"/>'),
  oven2: ink(dab('M4 13c2-11 22-11 24 0v15H4z', '#d9795c') + dab('M10 17h12v8H10z', '#ffc44d')),
  pot: ink(dab('M6 12h20v10c0 8-20 8-20 0z', '#8d9097') + '<path d="M4 12h24M14 8h4M3 17h3M26 17h3M10 6q-2-2 0-4M22 6q-2-2 0-4"/>'),
  tin: ink(dab('M5 8h22v19H5z', '#c3c9cd') + dab('M9 14h14v9H9z', '#ffc44d') + '<path d="M5 11h22"/>'),
  house: ink(dab('M7 15v13h18V15', '#f6e0b0') + dab('M2 16 16 4l14 12z', '#d9795c') + '<path d="M13 28v-7h6v7"/>'),
};
export const icon = id => ICONS[id] || '';
