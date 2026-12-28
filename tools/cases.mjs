// Writes the six picture case pages into public/. Run: node tools/cases.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url), M = './media/';
const at = (n) => (n.includes('/') ? n : `cases/${n}`).replace('.mp4', '');       // 'aurelia/tower' or a name from media/cases; .mp4 is a clip with a .webp poster
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Real size of a .webp, read from its header, so the page never jumps and nothing is cropped.
function size(name) {
  const b = readFileSync(new URL(`media/${at(name)}.webp`, pub)), kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
const img = (n, alt, extra = 'loading="lazy"') => { const [w, h] = size(n); if (n.endsWith('.mp4')) return `<video data-loop src="${M}${at(n)}.mp4" poster="${M}${at(n)}.webp" width="${w}" height="${h}" muted loop playsinline preload="none" aria-label="${alt}"></video>`; return `<img src="${M}${at(n)}.webp" alt="${alt}" width="${w}" height="${h}" decoding="async" ${extra}>`; };
const ar = (n) => { const [w, h] = size(n); return `--ar:${(w / h).toFixed(4)}`; };
const fig = (n, alt, more = '') => `<figure style="${ar(n)};--mw:${Math.round(size(n)[0] * 1.2)}px"${more}>${img(n, more ? '' : alt)}<figcaption>${alt}</figcaption></figure>`;
const lead = (h, p, size = '.26') => `<div class="lead-h"><h2 class="stretch" data-stretch data-h="${size}" data-text="${h}">${h}</h2>${p ? `<p data-lines>${p}</p>` : ''}</div>`;

// The overview of Ledger cut into its panels: name, x, y, width, height
const PANELS = [["side", 16, 16, 232, 1474], ["head", 270, 84, 1308, 54], ["card0", 270, 160, 249, 137], ["card1", 535, 160, 249, 137], ["card2", 800, 160, 249, 137], ["card3", 1064, 160, 249, 137], ["card4", 1329, 160, 249, 137], ["vol0", 270, 319, 952, 552], ["vol1", 1238, 319, 340, 552], ["low0", 270, 893, 952, 566], ["low1", 1238, 893, 340, 304], ["low2", 1238, 1213, 340, 254], ["top", 270, 16, 1308, 46]];

const S = {
  open: ([n, alt]) => `<section class="room open" data-scene="open" aria-label="Cover"><div class="pin"><figure style="${ar(n)}">${img(n, alt, 'fetchpriority="high"')}</figure></div></section>`,
  photo: ([n, alt, side = '']) => `<section class="photo ${side}"><figure>${img(n, alt)}</figure></section>`,
  ring: ([h, p, list, twice]) => `<section class="room">${lead(h, p)}<div class="room scene" data-scene="ring" data-grid style="--len:${Math.max(4, list.length * 0.55 + 1).toFixed(1)}"><div class="pin"><div class="ring">${list.map(([n, a]) => fig(n, a)).join('')}${twice ? list.map(([n, a]) => fig(n, a, ' aria-hidden="true"')).join('') : ''}</div></div></div></section>`,
  orbit: ([h, p, hero, list]) => `<section class="room">${lead(h, p)}<div class="room scene orbit" data-scene="orbit" data-grid style="--len:${list.length * 0.6 + 1}"><div class="pin"><div class="orbit-in">${img(hero[0], hero[1], 'class="hero-img"')}${list.map(([n, a]) => fig(n, a)).join('')}</div></div></div></section>`,
  fly: ([h, p, list]) => `<section class="room">${lead(h, p)}<div class="room scene" data-scene="fly" data-grid style="--len:${list.length * 0.85 + 1}"><div class="pin"><div class="fly">${list.map(([n, a]) => fig(n, a)).join('')}</div></div></div></section>`,
  long: ([h, p, n, alt, marks]) => `<section class="room">${lead(h, p)}<div class="room scene long" data-scene="long" style="--len:6" data-marks='${JSON.stringify(marks)}'><div class="pin">${img(n, alt, 'class="sheet" loading="lazy"')}</div></div></section>`,
  card: ([h, p, n, alt, words]) => `<section class="room">${lead(h, p)}<div class="room scene card3d" data-scene="card3d" data-grid style="--len:4.2" data-words='${JSON.stringify(words)}'><div class="pin"><div class="cards">${Array.from({ length: 5 }, (_, i) => img(n, i < 4 ? '' : alt)).join('')}</div></div></div></section>`,
  flight: ([h, p, n, alt, marks]) => `<section class="room">${lead(h, p)}<div class="room scene flight" data-scene="flight" style="--len:9" data-marks='${JSON.stringify(marks)}'><div class="pin"><video muted playsinline preload="none" poster="${M}${n}.webp" data-src="${M}${n}.mp4" data-small="${M}${n}-540.mp4" width="1600" height="900" aria-label="${alt}"></video></div></div></section>`,
  floors: ([h, p, n, alt, floors, views, types]) => `<section class="room">${lead(h, p)}<div class="room scene floors" data-scene="floors" style="--len:5.5" data-floors='${JSON.stringify(floors)}'><div class="pin"><div class="tower">${img(n, alt)}<i class="beam" aria-hidden="true"></i></div><div class="num" aria-hidden="true"></div><div class="side"><div class="types">${types.map(([a, b, from, to]) => `<div class="type" data-from="${from}" data-to="${to}"><b>${a}</b><span>${b}</span></div>`).join('')}</div><div class="peek" aria-hidden="true">${views.map(([k, of]) => img(`aurelia/floor-${k}`, '', `loading="lazy" data-of="${of.join(' ')}"`)).join('')}</div></div></div></div></section>`,
  evening: ([h, p, list, alt, words]) => `<section class="room">${lead(h, p)}<div class="room scene evening" data-scene="evening" style="--len:4.5" data-words='${JSON.stringify(words)}'><div class="pin"><div class="sky">${list.map((n, i) => img(n, i ? '' : alt)).join('')}</div><div class="dial" aria-hidden="true"><i></i></div></div></div></section>`,
  board: ([h, p, words]) => { const sheet = (t) => PANELS.map(([n, x, y, w, k]) => `<img src="${M}ledger/${n}-${t}.webp" alt="" width="${w}" height="${k}" style="left:${x}px;top:${y}px" data-x="${x}" data-y="${y}" data-w="${w}" data-h="${k}"${/head|top/.test(n) ? ' class="bare"' : ''} decoding="async">`).join(''); return `<section class="room">${lead(h, p)}<div class="room scene board" data-scene="board" role="img" aria-label="Ledger overview in the light and in the dark theme" style="--len:7" data-words='${JSON.stringify(words)}'><div class="pin"><div class="sheet-day">${sheet('light')}<i class="spot"></i></div><div class="night"><div class="sheet-night">${sheet('dark')}</div></div><svg class="cursor" viewBox="0 0 44 50" aria-hidden="true"><path d="M5 4 L5 38 L14 30 L20 44 L27 41 L21 27.5 L33 27 Z" fill="#0D0E16" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></div></div></section>`; },
  blocks: ([h, p, n, alt, way, worlds, words]) => `<section class="room">${h ? lead(h, p) : ''}<div class="room scene blocks${h ? " high" : ""}" data-scene="blocks" style="--len:${(way.length * 0.95 + 1).toFixed(1)}" data-way='${JSON.stringify(way)}' data-worlds="${worlds}" data-words='${JSON.stringify(words)}'><div class="pin">${img(n, alt, 'class="still" loading="lazy"')}</div></div></section>`,
  strip: ([h, list]) => `<section class="strip">${lead(h)}<div class="scene strip room" data-scene="strip" style="--len:${(list.length * 0.62 + 1).toFixed(1)};background:none"><div class="pin"><div class="track">${list.map(([n, a]) => `<figure style="${ar(n)}"><button type="button" aria-label="Enlarge: ${a}">${img(n, a)}</button><figcaption>${a}</figcaption></figure>`).join('')}</div></div></div></section>`,
};

const FLOORS = [{"n":5,"y0":0.8089,"y1":0.8502},{"n":6,"y0":0.7674,"y1":0.8089},{"n":7,"y0":0.7258,"y1":0.7674},{"n":8,"y0":0.6842,"y1":0.7258},{"n":9,"y0":0.6425,"y1":0.6842},{"n":10,"y0":0.6006,"y1":0.6425},{"n":11,"y0":0.5587,"y1":0.6006},{"n":12,"y0":0.5167,"y1":0.5587},{"n":13,"y0":0.4747,"y1":0.5167},{"n":14,"y0":0.4325,"y1":0.4747},{"n":15,"y0":0.3902,"y1":0.4325},{"n":16,"y0":0.3479,"y1":0.3902},{"n":17,"y0":0.3054,"y1":0.3479},{"n":18,"y0":0.2629,"y1":0.3054},{"n":19,"y0":0.2203,"y1":0.2629},{"n":20,"y0":0.1776,"y1":0.2203},{"n":21,"y0":0.1363,"y1":0.1776}];      // top and bottom edge of each floor on the picture
const PHONES = [['1', 'First screen'], ['2', 'Cases in numbers'], ['3', 'Mini Apps'], ['4', 'AI'], ['5', 'Process'], ['6', 'Stack']].map(([n, a]) => [`freeblock/ph-${n}`, a]);
const SCREENS = [['1', 'First screen'], ['2', 'What we build'], ['3', 'Cases in numbers'], ['4', 'Services'], ['5', 'AI for business'], ['6', 'Process'], ['7', 'Technologies and networks']].map(([n, a]) => [`freeblock/d-${n}`, a]);

const pages = [
{ id: 'beexpay', name: 'BeeXPay', title: 'BeeXPay App', c: '#c9bfff', g: '#14121f', steel: '#4d3fc9',
  sum: 'A crypto bank that feels as familiar as regular money.',
  desc: 'BeeXPay: crypto wallet, payment cards and travel eSIM in one app. Case study by Dmitry Dovgal.',
  info: [['Project', 'Responsive website and mobile app'], ['Work', 'Product structure, user flows, UI, design system'], ['Industry', 'Fintech, crypto banking'], ['Timeline', '1 month']],
  link: 'https://beexpay.app/',
  story: [['The product', 'A crypto wallet, payment cards, daily spending and travel services in one place. Add funds, exchange assets, pay by card and stay connected with eSIM.'], ['The task', 'Combine a crypto wallet with the familiar tools of a bank. One clear journey, from registration and the first top-up to issuing a card and paying with it.'], ['The idea', 'Keep every flow clear and calm, so trust comes from the interface itself. Violet, orange and 3D objects give the brand a face of its own.']],
  scenes: [['open', ['beexpay-case-01', 'BeeXPay website: Spend crypto like everyday money']], ['card', ['The card', 'Virtual and physical cards in several tiers, with limits, top-ups and a freeze button.', 'beexpay-card', 'Violet BeeXPay Visa card', ['Issue it', 'Top it up', 'Freeze it', 'Pay with it']]], ['photo', ['beexpay-case-06', 'Hands holding a phone with the Travel Hub and a BeeXPay card']], ['strip', ['In detail', [['beexpay-case-04', 'Wallet, activity and cards'], ['beexpay-case-02', 'Website sections'], ['beexpay-case-07', 'Cards, limits and eSIM plans'], ['beexpay-case-03', 'Everyday payments and travel'], ['beexpay-case-05', 'eSIM countries and the VIP card'], ['beexpay-01', 'Wallet and card, the key visual']]]], ['photo', ['beexpay-case-08', 'BeeXPay website on a laptop', 'r']]],
  techH: 'A connected product, from wallet to travel.',
  jobs: [['Wallet', 'Dashboard, asset balances and activity, with top-up, transfer and instant exchange.'], ['Cards', 'Virtual and physical cards, details, limits, temporary freeze, 3D Secure and Apple Pay setup.'], ['Travel', 'Local and regional eSIM plans by country, data and duration. Lounge Access, Fast Track, Meet & Greet.'], ['Security', 'Password, 2FA and biometric settings, notifications and operation statuses.'], ['Website', 'A responsive landing page that explains the product before the first sign-up.'], ['Design system', 'One set of components for the website and the mobile app.']] },

{ id: 'superearn', name: 'SuperEarn', title: 'SuperEarn App', c: '#ffd42e', g: '#191608', steel: '#0f6ea8',
  sum: 'Staking, farming, swaps and bridges in one friendly app.',
  desc: 'SuperEarn: a non-custodial DeFi app with a mascot. Case study by Dmitry Dovgal.',
  info: [['Project', 'DeFi app and responsive website'], ['Work', 'Product and UX/UI design'], ['Industry', 'DeFi, multichain wallet'], ['Timeline', '2 months']],
  link: 'https://superearn.com/',
  story: [['The product', 'SuperEarn connects people with yield pools across many blockchains. They compare opportunities and follow rewards, and their assets stay under their own control.'], ['The task', 'DeFi yields are spread across protocols and networks. Pools are hard to compare, strategies hard to understand, assets hard to follow.'], ['The idea', 'Bring discovery and everyday actions together in one light interface, and let a cheerful lightning bolt lead the way.']],
  scenes: [['open', ['superearn-project-01', 'SuperEarn onboarding and wallet screens']], ['orbit', ['Super hero', 'One mascot, nine reasons to use the app.', ['superearn-04', 'SuperEarn mascot: a lightning bolt in sunglasses with a cup of coffee'], [['superearn-card-1', 'Send and receive'], ['superearn-card-2', 'Escrow security'], ['superearn-card-3', 'Fiat integration'], ['superearn-card-4', 'Earn'], ['superearn-card-5', 'Buy'], ['superearn-card-6', 'Trust system'], ['superearn-card-7', 'Full flexibility'], ['superearn-card-8', 'Instant chat'], ['superearn-card-9', 'Fraud protection']]]], ['photo', ['superearn-project-06', 'A woman with a phone and the mascot on her shoulder']], ['ring', ['The wallet', 'Networks, swaps and transfers, each on one simple screen.', [['superearn-ph-1', 'Choose a network'], ['superearn-ph-2', 'Swap'], ['superearn-ph-3', 'Receive'], ['superearn-ph-4', 'Balance'], ['superearn-ph-5', 'Settings']], true]], ['strip', ['In detail', [['superearn-project-03', 'The mascot in flight'], ['superearn-project-05', 'Marketplace and payment flow'], ['superearn-project-04', 'Profile'], ['superearn-project-07', 'Features and benefits']]]]],
  techH: 'A clearer route from assets to rewards.',
  jobs: [['Discovery', 'Yield pools and DeFi opportunities that can be compared side by side.'], ['Earning', 'Staking, restaking, farming and liquidity-pool deposits with reward information.'], ['Cross-chain', 'Swaps and bridges between networks, plus browsing by blockchain and protocol.'], ['Portfolio', 'Positions, activity and daily rewards, ready to claim or reinvest.'], ['Calculator', 'An estimate of the possible return over time.'], ['Website', 'A responsive landing page for the platform and its core services.']] },

{ id: 'splitbill', name: 'Split Bill', title: 'Split Bill', c: '#ff7a52', g: '#1f110c', steel: '#c9431f',
  sum: 'Scan the receipt, pick what you ate, see who has paid.',
  desc: 'Split Bill: a Telegram Mini App for splitting restaurant bills. Case study by Dmitry Dovgal.',
  info: [['Project', 'Telegram Mini App, MVP'], ['Work', 'Product design and front-end'], ['Industry', 'Payments, social'], ['Timeline', 'November 2026']],
  story: [['The product', 'One person uploads the receipt and friends join by invitation. Everyone taps what they ordered, and the app keeps the total and the payment status.'], ['The task', 'Group dinners end with a photo of the receipt, a calculator and a long chat. Shared dishes make a simple payment surprisingly stressful.'], ['The idea', 'As light as a chat. Obvious for guests who open it once, and honest about money: it tracks who owes what and never holds funds.']],
  scenes: [['open', ['splitbill-case-01', 'Split Bill: Split the bill. Keep the good memories.']], ['ring', ['All around', 'The whole way from a photo of the receipt to a settled table.', [['01', 'Start a bill'], ['02', 'Upload the receipt'], ['03', 'Let it read'], ['04', 'Pick your items'], ['05', 'See your share'], ['06', 'Follow the group'], ['07', 'Your account'], ['08', 'Bill history'], ['09', 'Bill details'], ['10', 'Invite friends'], ['11', 'Statistics'], ['12', 'Settings']].map(([n, a]) => [`splitbill-ph-${n}`, a])]], ['strip', ['In detail', [['splitbill-case-02', 'A bill in three taps'], ['splitbill-case-03', 'Checking the receipt'], ['splitbill-case-04', 'Shared bill, personal and group summary'], ['splitbill-case-05', 'The complete flow'], ['splitbill-case-06', 'Profile and history'], ['splitbill-case-07', 'Invitations and statistics'], ['splitbill-case-08', 'Visual language']]]], ['photo', ['splitbill-home', 'Two Split Bill screens on a coral background']]],
  techH: 'From a photo of a receipt to a settled table.',
  nums: [['core screens', '13'], ['receipt languages', '3'], ['money held by the app', '0']],
  jobs: [['Receipt', 'Upload with on-device recognition in English, Russian and Ukrainian, then a review step for names, quantities and prices.'], ['Shared bill', 'Every guest taps the items they ordered. Shared dishes are split between several people.'], ['Payment status', 'A personal total with a one-tap “Mark as paid”, and an overview for the whole group.'], ['Invitations', 'A link or a QR code, with a live list of everyone who has joined.'], ['Account', 'History with filters, bill details, monthly statistics, settings and privacy.'], ['Visual language', 'Coral, butter and ink on cream, set in Inter. Loading, error and empty states for every data screen.']] },

{ id: 'aurelia', name: 'Aurelia', title: 'Aurelia', c: '#ecc78f', g: '#17110b', steel: '#6e4a2b', own: true,
  sum: 'A tower you can fly around, enter and walk through.',
  desc: 'Aurelia Residences: a real-time 3D website for a residential tower. Case study by Dmitry Dovgal.',
  info: [['Project', 'Concept website, AURELIA RESIDENCES'], ['Work', 'Concept, web design, 3D, front-end'], ['Industry', 'Real estate'], ['Built with', 'Three.js, WebGL 2, React']],
  link: 'https://dmitrydovgal.github.io/aurelia-residences-v2/v2/',
  story: [['The product', 'A website for a fictional residential tower. The scroll takes you from the river to the terraces, then you choose a floor and step inside.'], ['The task', 'Property websites list square metres. This one had to sell a feeling: the light in the living room, the view from that exact height, the city at night.'], ['The idea', 'Make the building real. The camera never cuts: one path leads around the tower, through an open terrace door and into a furnished home.']],
  scenes: [['flight', ['One take', 'From the river to the sofa without a single cut. Scroll to fly.', 'aurelia/flight', 'Flight around the tower and into an apartment', [[0, 'Arrive by the river'], [0.2, 'Along the terraces'], [0.4, 'Over the roof pool'], [0.62, 'Pick a floor'], [0.84, 'Step inside']]]], ['floors', ['Your floor', 'Seventeen floors, three kinds of homes. The view belongs to the height you choose.', 'aurelia/tower', 'The tower at dusk with lit windows', FLOORS, [[6, [5, 6, 7]], [8, [8, 9]], [10, [10]], [12, [11, 12, 13]], [15, [14, 15, 16]], [18, [17, 18, 19, 20]], [21, [21]]], [['Classic', 'Floors 5–10. Pale ash, white plaster and an easy, open plan.', 5, 10], ['Signature', 'Floors 11–20. Honed stone, walnut and hidden light.', 11, 20], ['Penthouse', 'Floor 21. One residence with a pool of its own.', 21, 21]]]], ['fly', ['Inside', 'Every room is furnished, and you can walk through all of them.', [['aurelia/ph-lounge', 'Lounge, Penthouse'], ['aurelia/sg-dining', 'Dining room, Signature'], ['aurelia/cl-living', 'Living room, Classic'], ['aurelia/sg-bath', 'Bathroom, Signature'], ['aurelia/ph-bedroom', 'Bedroom, Penthouse'], ['aurelia/sg-kitchen', 'Kitchen, Signature']]]], ['evening', ['Evening', 'The sun goes down over the river while you stay on the terrace.', Array.from({ length: 6 }, (_, i) => `aurelia/evening-${i}`), 'Penthouse pool terrace', ['Golden hour', 'Dusk', 'Night']]], ['strip', ['In detail', [['aurelia/ui-arrival', 'First screen'], ['aurelia/ui-floors', 'Choosing a floor'], ['aurelia/ui-walk', 'Walk mode with the plan'], ['aurelia/ph-dining', 'Dining room, Penthouse'], ['aurelia/cl-kitchen', 'Kitchen, Classic'], ['aurelia/sg-bedroom', 'Bedroom, Signature'], ['aurelia/ph-bath', 'Bathroom, Penthouse'], ['aurelia/cl-bedroom', 'Bedroom, Classic']]]]],
  techH: 'No film and no 3D files. The city is drawn as you scroll.',
  nums: [['floors to step into', '17'], ['furnished residences', '3'], ['downloaded 3D models', '0']],
  jobs: [['The tower', 'The building, the city blocks, the river, the trees and the clouds are generated by code.'], ['One path', 'Arrival, architecture, sky terrace, choice of a floor and night are points on a single camera path.'], ['Choice of a floor', 'Floors light up under the cursor, a finger or the keyboard. A click flies the camera through the terrace door.'], ['Walk mode', 'Click the floor to walk there, drag to look around. A small plan leads to every room and to the terrace.'], ['Light', 'Light in the residences is path-traced once and stored. Golden hour, dusk and night can be switched at any time.'], ['Every device', 'Quality follows the graphics card and the frame time. Without WebGL 2 the page shows a still picture.']] },

{ id: 'ledger', name: 'Ledger', title: 'Ledger', c: '#8d9aff', g: '#0e1024', steel: '#3d4ef5', own: true,
  sum: 'A calm console for money that moves between banks.',
  desc: 'Ledger: an operator console and a bank cabinet for cross-border transfers. Case study by Dmitry Dovgal.',
  info: [['Project', 'Web console, clickable prototype'], ['Work', 'Product design, UI, design system, front-end'], ['Industry', 'Fintech, bank transfers'], ['Themes', 'Light and dark']],
  link: 'https://dmitrydovgal.github.io/ledger/console-e/index.html#/login',
  story: [['The product', 'A console for the team that runs transfers between banks in the Emirates and Hong Kong, and a cabinet where each bank sees its own payments.'], ['The task', 'Transfers, approvals, reserves, compliance and monitoring in one place. An operator has to see what needs attention before reading a single table.'], ['The idea', 'Big numbers, few colours, a lot of air. Black marks what waits for you, blue marks what works, and everything else stays quiet.']],
  scenes: [['open', ['ledger/login.mp4', 'Signing in to Ledger: the logo writes itself, two-step verification opens the overview']], ['board', ['Overview', 'Everything the shift needs, on one screen.', ['The whole day at once', 'Same screen, night shift']]], ['fly', ['In motion', 'Every screen arrives in the order you read it.', [['ledger/m3.mp4', 'Move through the sections'], ['ledger/m5.mp4', 'Send a new tariff for approval'], ['ledger/m4.mp4', 'Watch the system']]]], ['ring', ['In a hand', 'The same console for an operator who is away from the desk.', [['ledger/ph-login', 'Sign in'], ['ledger/ph-overview', 'Overview'], ['ledger/ph-transfers', 'Transfers'], ['ledger/ph-approvals', 'Approvals'], ['ledger/ph-cabinet', 'Bank cabinet'], ['ledger/ph-reserves', 'Reserves'], ['ledger/ph-netflows', 'Net flows'], ['ledger/ph-monitoring', 'Monitoring']]]], ['strip', ['In detail', [['ledger/d-approvals', 'Approvals'], ['ledger/d-transfers', 'Transfers'], ['ledger/d-reserves', 'Reserves'], ['ledger/d-netflows', 'Net flows'], ['ledger/d-compliance', 'Compliance review queue'], ['ledger/d-monitoring', 'Monitoring']]]]],
  techH: 'What needs attention comes first.',
  jobs: [['Overview', 'Work queues, transfer volume, the state of the ledger, reserves and alerts. Each block leads to its own section.'], ['Approvals', 'Critical operations take effect only after a second employee approves them. The request shows who asked, what changes and why.'], ['Transfers', 'Search by number, status, direction and date, with screening and ledger status in every row.'], ['Reserves', 'Available, reserved and minimum balances by account, with a warning before the money runs short.'], ['Compliance', 'A review queue with risk scores, document requests and a log of every decision.'], ['Bank cabinet', 'The same system through the eyes of a bank: its own transfers, exports and users.']] },

{ id: 'freeblock', name: 'FreeBlock', title: 'FreeBlock', c: '#8fa6ff', g: '#04061a', steel: '#0032ff', own: true,
  sum: 'One set of blocks builds the whole page.',
  desc: 'FreeBlock: a home page told as one continuous 3D shot. Case study by Dmitry Dovgal.',
  info: [['Project', 'Home page redesign'], ['Work', 'Web design, 3D, motion, front-end'], ['Industry', 'Web3 development'], ['Built with', 'Three.js, GLSL, Lenis']],
  link: 'https://dmitrydovgal.github.io/freeblock-redesign/',
  story: [['The company', 'FreeBlock builds Telegram Mini Apps, crypto wallets, payment services and smart contracts, from the first idea to life after the release.'], ['The task', 'Twelve services, dozens of cases, a process and a stack. A visitor should feel what the company does before reading the list.'], ['The idea', 'Take the name literally. The same blocks fly as a bird, count the projects, become each service and close into a chain.']],
  scenes: [['blocks', ['', '', 'freeblock/still-1', 'A white bird made of blocks on a blue sky', [[0], [1], [2], [4], [5], [6], [7], [8], [9], [20, 9.5, 17.5]], 'blue blue blue light light light light light light ink', ['A flock of blocks', 'falls apart', 'becomes a product', 'cases', 'blockchains', 'technologies', 'years', 'Mini Apps', 'Wallets', 'AI assistants']]], ['ring', ['On a phone', 'Fewer and larger blocks, the same journey.', PHONES]], ['blocks', ['One fall', 'Four steps up, then a jump from the last one straight into the stack.', 'freeblock/still-2', 'Four blue steps with numbers', [[30], [31], [32], [33], [34], [35], [36]], 'light light light light light ink ink', ['Task and estimate', 'Architecture and prototype', 'Development and tests', 'Launch and growth', 'One team all the way', 'A stack for the task', 'link by link']]], ['strip', ['In detail', SCREENS]]],
  techH: 'Forty camera frames, and no two sections share a move.',
  nums: [['blocks in the scene', '9,216'], ['shapes they build', '25'], ['3D files', '0']],
  jobs: [['One shot', 'The page is a film with the scroll as its timeline. It plays forwards and backwards and always gives the same picture.'], ['The shapes', 'The bird, the numbers, twelve services, the steps and the chain are built by code from the same blocks.'], ['The flights', 'Every change has its own wave, swirl and tumble, computed on the graphics card.'], ['The colour', 'Only brand blue, white and ink. Each part of the page decides which one is the air and which one is the material.'], ['The cursor', 'Blocks move aside when the cursor passes. It works in the scenes above too.'], ['Every device', 'Phones get fewer, larger blocks. Without WebGL 2 the page stays a plain, fully readable document.']] },
];

const tpl = readFileSync(new URL('vitworker.html', pub), 'utf8');
const mark = tpl.match(/<svg width="0"[\s\S]*?<\/svg>/)[0], top = tpl.match(/<header class="top">[\s\S]*?<\/header>/)[0];
pages.forEach((d, i) => {
  const n = pages[i + 1] || { id: 'vitworker', title: 'Vitworker', c: '#5aa5ff', g: '#07111f' };
  const arr = '<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12"/></svg>';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0b0b12">
<meta name="description" content="${d.desc}">
<title>${d.name} — Dmitry Dovgal</title>
<link rel="icon" href="./mark.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Manrope:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="./style.css">
<link rel="stylesheet" href="./case.css">
<link rel="stylesheet" href="./gallery.css">${d.own ? '\n<link rel="stylesheet" href="./signature.css">' : ''}
<script>document.documentElement.classList.add('js')</script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js" defer></script>
<script src="./core.js" defer></script>
<script src="./pattern.js" defer></script>
${d.own ? '<script src="./signature.js" defer></script>\n' : ''}<script src="./gallery.js" defer></script>
</head>
<body class="case-page shots-page" style="--c:${d.c};--g:${d.g};--steel:${d.steel};--nc:${n.c};--ng:${n.g}">
${mark}
<div class="loader" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
${top}

<main id="top">
<section class="c-head">
  <h1 class="stretch" data-stretch data-h=".36" data-text="${d.name}">${d.name}</h1>
  <p class="c-sum" data-lines>${d.sum}</p>
  <div class="c-info">
    <dl>${d.info.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    ${d.link ? `<a class="pill" href="${d.link}" target="_blank" rel="noreferrer"><span class="roll"><span>Open the website</span><span aria-hidden="true">Open the website</span></span>${arr}</a>` : ''}
  </div>
</section>

<section class="c-story">
${d.story.map(([a, b]) => `  <article><h2>${a}</h2><p>${b}</p></article>`).join('\n')}
</section>

${d.scenes.map(([k, a]) => S[k](a)).join('\n\n')}

<section class="tech" aria-labelledby="tech-h">
  <h2 id="tech-h" data-lines>${d.techH}</h2>
${d.nums ? `  <dl class="nums">${d.nums.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>\n` : ''}  <ol class="jobs">
${d.jobs.map(([a, b]) => `    <li><span class="fill" aria-hidden="true"></span><h3>${a}</h3><div><p>${b}</p></div></li>`).join('\n')}
  </ol>
</section>

<a class="next" href="./${n.id}.html">
  <span>Next case</span>
  <strong class="stretch" data-stretch data-h=".3" data-text="${n.title}">${n.title}</strong>
</a>
</main>
</body>
</html>
`;
  writeFileSync(new URL(`${d.id}.html`, pub), html.replace(/&(?!\w+;|#)/g, '&amp;')); console.log(d.id, html.length);
});
