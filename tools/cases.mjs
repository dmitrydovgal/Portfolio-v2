// Writes the six picture case pages into public/. Run: node tools/cases.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url), M = './media/cases/';
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Real size of a .webp, read from its header, so the page never jumps and nothing is cropped.
function size(name) {
  const b = readFileSync(new URL(`media/cases/${name}.webp`, pub)), kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
const img = (n, alt, extra = 'loading="lazy"') => { const [w, h] = size(n); return `<img src="${M}${n}.webp" alt="${alt}" width="${w}" height="${h}" decoding="async" ${extra}>`; };
const ar = (n) => { const [w, h] = size(n); return `--ar:${(w / h).toFixed(4)}`; };
const fig = (n, alt, more = '') => `<figure style="${ar(n)};--mw:${Math.round(size(n)[0] * 1.2)}px"${more}>${img(n, more ? '' : alt)}<figcaption>${alt}</figcaption></figure>`;
const lead = (h, p, size = '.26') => `<div class="lead-h"><h2 class="stretch" data-stretch data-h="${size}" data-text="${h}">${h}</h2>${p ? `<p data-lines>${p}</p>` : ''}</div>`;

const S = {
  open: ([n, alt]) => `<section class="room open" data-scene="open" aria-label="Cover"><div class="pin"><figure style="${ar(n)}">${img(n, alt, 'fetchpriority="high"')}</figure></div></section>`,
  photo: ([n, alt, side = '']) => `<section class="photo ${side}"><figure>${img(n, alt)}</figure></section>`,
  ring: ([h, p, list, twice]) => `<section class="room">${lead(h, p)}<div class="room scene" data-scene="ring" data-grid style="--len:${Math.max(4, list.length * 0.55 + 1).toFixed(1)}"><div class="pin"><div class="ring">${list.map(([n, a]) => fig(n, a)).join('')}${twice ? list.map(([n, a]) => fig(n, a, ' aria-hidden="true"')).join('') : ''}</div></div></div></section>`,
  orbit: ([h, p, hero, list]) => `<section class="room">${lead(h, p)}<div class="room scene orbit" data-scene="orbit" data-grid style="--len:${list.length * 0.6 + 1}"><div class="pin"><div class="orbit-in">${img(hero[0], hero[1], 'class="hero-img"')}${list.map(([n, a]) => fig(n, a)).join('')}</div></div></div></section>`,
  fly: ([h, p, list]) => `<section class="room">${lead(h, p)}<div class="room scene" data-scene="fly" data-grid style="--len:${list.length * 0.85 + 1}"><div class="pin"><div class="fly">${list.map(([n, a]) => fig(n, a)).join('')}</div></div></div></section>`,
  long: ([h, p, n, alt, marks]) => `<section class="room">${lead(h, p)}<div class="room scene long" data-scene="long" style="--len:6" data-marks='${JSON.stringify(marks)}'><div class="pin">${img(n, alt, 'class="sheet" loading="lazy"')}</div></div></section>`,
  card: ([h, p, n, alt, words]) => `<section class="room">${lead(h, p)}<div class="room scene card3d" data-scene="card3d" data-grid style="--len:4.2" data-words='${JSON.stringify(words)}'><div class="pin"><div class="cards">${Array.from({ length: 5 }, (_, i) => img(n, i < 4 ? '' : alt)).join('')}</div></div></div></section>`,
  strip: ([h, list]) => `<section class="strip">${lead(h)}<div class="scene strip room" data-scene="strip" style="--len:${(list.length * 0.62 + 1).toFixed(1)};background:none"><div class="pin"><div class="track">${list.map(([n, a]) => `<figure style="${ar(n)}"><button type="button" aria-label="Enlarge: ${a}">${img(n, a)}</button><figcaption>${a}</figcaption></figure>`).join('')}</div></div></div></section>`,
};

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

{ id: 'crocobit', name: 'CrocoBit', title: 'CrocoBit', c: '#2bea5f', g: '#08190f', steel: '#0b5a29',
  sum: 'A racing game for crypto traders, with crocodiles.',
  desc: 'CrocoBit: a GameFi platform with a racing game and an NFT collection. Case study by Dmitry Dovgal.',
  info: [['Project', 'Landing page and game dashboard'], ['Work', 'Product and UX/UI design'], ['Industry', 'GameFi, NFT'], ['Timeline', '3 months']],
  story: [['The product', 'CrocoBit joins a custom NFT collection, a racing game for traders, token swaps and rewards for NFT holders.'], ['The task', 'Bring traders, collectors and players into one world, and explain all of it on one page before anyone connects a wallet.'], ['The idea', 'The landing page tells the story and the economy. The dashboard is a neon control room for minting heroes, growing a team and following every reward.']],
  scenes: [['open', ['crocobit-home-preview', 'CrocoBit heroes under the logo']], ['long', ['One page', 'The whole landing page in a single flight.', 'crocobit-01', 'Full CrocoBit landing page', [[0, 'Four heroes'], [0.17, 'Smart contract'], [0.35, 'NFT collection'], [0.48, 'Tokenomics'], [0.67, 'Roadmap'], [0.79, 'Join and play']]]], ['fly', ['Control room', 'The game dashboard: wallet, mint, race.', [['crocobit-win-1', 'Your account'], ['crocobit-win-2', 'Mint a hero'], ['crocobit-win-3', 'Off to the race']]]], ['strip', ['In detail', [['crocobit-landing-01', 'Hero with four characters'], ['crocobit-landing-02', 'Key features'], ['crocobit-landing-03', 'Four heroes, four roles'], ['crocobit-landing-04', 'Tokenomics'], ['crocobit-landing-05', 'Roadmap in four phases'], ['crocobit-landing-06', 'Community and first steps'], ['crocobit-dash-04', 'Team and history'], ['crocobit-dash-06', 'Four breakpoints']]]], ['photo', ['crocobit-dash-01', 'CrocoBit dashboard: Play. Collect. Earn.']]],
  techH: 'Collect, race and earn with on-chain assets.',
  jobs: [['NFT heroes', 'Four collectible characters: Architector, Magus, Cutthroat and Neuro-Defender. Upgrades connect them to the game.'], ['Racing', 'An online game for crypto traders, with egg assets and three types of races.'], ['Tokenomics', 'Supply, price and a distribution diagram that can be read at a glance.'], ['Rewards', 'Staking, farming and a three-level referral program.'], ['Dashboard', 'Wallet, Mystery NFT box, team and history, designed for four breakpoints.'], ['Technology', 'BNB Smart Chain, Solidity, Node.js, React and Web3.']] },

{ id: 'niradex', name: 'NiraDex', title: 'NiraDex', c: '#3fd9c0', g: '#081917', steel: '#0a6f62',
  sum: 'A command center for trading on many chains.',
  desc: 'NiraDex: a Web3 platform for DEX trading. Case study by Dmitry Dovgal.',
  info: [['Project', 'Website and trading platform'], ['Work', 'Product and UX/UI design'], ['Industry', 'Web3, DEX trading'], ['Timeline', '1 month']],
  story: [['The product', 'Token discovery, fast purchases, portfolio analytics, wallets and automated trading in one interface for active traders.'], ['The task', 'Turn on-chain data into quick decisions. Monitoring, new pairs, sniper tools and asset management had to share one workspace.'], ['The idea', 'A dark, quiet system built for tables, charts and cards. Colour appears only where the trader has to act.']],
  scenes: [['open', ['evadex-case-01', 'Platform homepage: Your technology partner in the world of dex']], ['fly', ['Terminal', 'Six workspaces, one way of working.', [['evadex-win-1', 'New pairs'], ['evadex-win-2', 'Trading'], ['evadex-win-3', 'Sniper'], ['evadex-win-4', 'Settings'], ['evadex-win-5', 'Wallet manager'], ['evadex-win-6', 'Referrals']]]], ['photo', ['evadex-case-05', 'Billboard on a street: Your technology partner in the world of dex']], ['strip', ['In detail', [['evadex-case-04', 'Token Explorer and Pump Vision'], ['evadex-case-02', 'New pairs'], ['evadex-case-06', 'Trading screen'], ['evadex-case-07', 'Early access and new pairs on a phone'], ['evadex-case-08', 'Sniper, settings, wallets, referrals']]]], ['photo', ['evadex-case-03', 'Portfolio analyzer on a desktop display', 'r']]],
  techH: 'Everything a trader needs, in one workspace.',
  jobs: [['New pairs', 'A live table with liquidity, market cap, volume, creation time and a quick-buy button. Filters go down to security parameters.'], ['Trading', 'Chart, order book, history, positions and holders next to the buy and sell panel.'], ['Sniper', 'Network, gas, slippage, MEV protection, purchase amount and sell-at-peak.'], ['Portfolio', 'Open positions, realized and unrealized profit, and allocation by network.'], ['Wallets', 'Create, connect, withdraw, distribute and consolidate assets.'], ['Networks', 'Ethereum, Binance Smart Chain, Arbitrum, Blast, Coinbase and Solana.']] },

{ id: 'artbot', name: 'ArtBot', title: 'ArtBot', c: '#8d8fff', g: '#0f1030', steel: '#3239f1',
  sum: 'Legal help that starts with a simple question.',
  desc: 'ArtBot: an AI assistant for legal and migration questions. Case study by Dmitry Dovgal.',
  info: [['Project', 'AI platform, MVP concept'], ['Work', 'Product and UX/UI design'], ['Industry', 'LegalTech, AI'], ['Timeline', '2 months']],
  story: [['The product', 'An AI assistant that explains legal and migration questions, guides step by step and helps prepare documents.'], ['The task', 'One path from free guidance to registration, a questionnaire and uploads, with a specialist ready when a person needs one.'], ['The idea', 'Everything begins in a chat. An answer can become a checklist, a checklist a request, and a request reaches a specialist.']],
  scenes: [['open', ['artbot-case-07', 'ArtBot chat on a phone']], ['fly', ['The answer', 'Ask, read the sources, keep the documents close.', [['artbot-win-1', 'Ask a question'], ['artbot-win-2', 'Get an answer']]]], ['photo', ['artbot-case-06', 'A man looking at his phone next to the ArtBot logo']], ['strip', ['In detail', [['artbot-case-01', 'Website and modules'], ['artbot-case-02', 'A new chat'], ['artbot-case-04', 'Pricing and contacts'], ['artbot-case-05', 'Consultation with sources and documents']]]], ['photo', ['artbot-case-03', 'ArtBot chat on a laptop in the sun', 'r']]],
  techH: 'From an AI answer to a specialist.',
  jobs: [['AI chat', 'Conversation history, language switching, a delay indicator and clear error states. A permanent note says that answers are not legal advice.'], ['Checklists', 'An answer can be saved to the profile as a step-by-step list.'], ['Documents', 'Uploads with format checks, size limits and secure storage.'], ['Handoff', '“Do it for me” sends the request to a specialist through the CRM.'], ['Admin panel', 'Users, documents, leads and the knowledge base, with roles, 2FA and an audit trail.'], ['Privacy', 'GDPR consent with version history, deletion requests and removal of inactive profiles.']] },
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
<link rel="stylesheet" href="./gallery.css">
<script>document.documentElement.classList.add('js')</script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js" defer></script>
<script src="./core.js" defer></script>
<script src="./pattern.js" defer></script>
<script src="./gallery.js" defer></script>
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
