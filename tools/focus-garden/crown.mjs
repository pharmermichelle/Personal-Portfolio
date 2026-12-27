// Isolated hat layer in the Hub's 180 × 244 avatar coordinate system.
export const crownId='golden-sunflower-crown';
export const title='Golden Sunflower Crown';
const petals=Array.from({length:12},(_,i)=>`<ellipse cy="-18" rx="7" ry="14" fill="#ffd54d" transform="rotate(${i*30})"/>`).join('');
export const layer=`<g transform="translate(90 16) scale(.55 .42)" stroke="#522f20" stroke-width="3" stroke-linejoin="round">
  <path fill="#f0a731" d="M-96-9Q0 29 96-9L84 31Q0 55-84 31Z"/>
  <path fill="#ffe480" d="M-87 22Q0 46 87 22L84 31Q0 55-84 31Z"/>
  ${[-1,1].map(n=>`<g transform="scale(${n} 1)"><path fill="#8ac66e" d="M24 7Q44-36 80-29Q72 1 24 7Z"/><path d="M30 5L65-21" fill="none"/><circle cx="65" cy="14" r="5" fill="#fff09b"/></g>`).join('')}
  ${petals}<circle r="15" fill="#8a4526"/><path stroke="#f6bd62" stroke-linecap="round" d="M-6-5h1M5-5h1M0 4h1"/>
  </g>`;
