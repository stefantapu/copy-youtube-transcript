import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const copy = (await readFile('extension/content.js', 'utf8')).match(/'([M]8 5a[^']+)'/)[1];
const icon = (await readFile('scripts/icon.svg', 'utf8')).replace('width="128" height="128"', 'width="68" height="68"');
const toolbar = `
<g fill="#292929">
  <rect x="0" width="145" height="40" rx="20"/>
  ${[173,221,269,317,365].map(cx=>'<circle cy="20" r="20" cx="'+cx+'"/>').join('')}
</g>
<g fill="none" stroke="#f6f6f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
 <path transform="translate(209 8)" d="${copy}"/>
 <path d="M88 8v24" stroke="#606060" stroke-width="1"/>
 <path transform="translate(16 10)" fill="white" d="M1 8h3v10H1zM7 8l4-7q3 0 1 6h6q2 0 1 4l-2 6q0 1-3 1H7Z"/>
 <path transform="translate(125 30) rotate(180)" d="M1 8h3v10H1zM7 8l4-7q3 0 1 6h6q2 0 1 4l-2 6q0 1-3 1H7Z"/>
 <path d="M163 29q0-12 11-14v-5l10 9-10 9v-5q-5-1-11 6Z"/>
 <path d="M309 11h16v19l-8-5-8 5Z"/>
</g>
<text fill="#fff" x="48" y="25" font-size="14" font-weight="bold">1.2k</text>
<g fill="#fff"><path d="M269 9q2 9 11 11-9 2-11 11-2-9-11-11 9-2 11-11Z"/>
<circle cx="358" cy="20" r="1.6"/><circle cx="365" cy="20" r="1.6"/><circle cx="372" cy="20" r="1.6"/></g>
<circle cx="221" cy="20" r="24" fill="none" stroke="#ff5264" stroke-width="1.6"/>
<rect x="161" y="57" width="120" height="32" fill="#505050" rx="8"/>
<text font-size="13" fill="#fff" text-anchor="middle" x="221" y="78">Copy transcript</text>
<path d="M229 31l5 22 5-7 8-2Z" fill="#fff" stroke="#111" stroke-width="1.2"/>
`;

async function save(name,w,h,body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Arial, sans-serif">
    <rect width="100%" height="100%" fill="#111113"/>${body}</svg>`;
  await sharp(Buffer.from(svg)).removeAlpha().png().toFile('store/'+name+'.png');
}
await save('preview',1280,800,`
  <g transform="translate(87 78)">${icon}</g>
  <text x="174" y="124" fill="#f3f3f5" font-size="32" font-weight="bold">Copy Transcript for YouTube</text>
  <text x="84" y="262" fill="white" font-weight="bold" font-size="82" letter-spacing="-3">One click. <tspan fill="#ff6877">Full transcript.</tspan></text>
  <text x="89" y="330" fill="#c6c6d0" font-size="34">Paste plain text without timestamps into your notes.</text>
  <rect x="84" y="410" width="1112" height="307" rx="32" fill="#0f0f0f" stroke="#37373a" stroke-width="2"/>
  <g transform="translate(178 468) scale(2.4)">${toolbar}</g>
`);
await save('tile',440,280,`
  <g transform="translate(31 30) scale(.8)">${icon}</g>
  <text x="30" y="142" fill="white" font-weight="bold" font-size="44" letter-spacing="-1">Copy Transcript</text>
  <text x="32" y="188" fill="#ff6877" font-size="35" font-weight="bold">for YouTube</text>
  <text x="32" y="244" fill="#d0d0d8" font-size="21">One click. No timestamps.</text>
`);
