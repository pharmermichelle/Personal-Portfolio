// Original garden stamps. Each has the same 80-unit cell and shadow baseline.
const leaf='<path d="M40 55Q9 60 8 28Q37 25 40 55" fill="#75b855"/><path d="M40 55Q43 23 72 24Q72 52 40 55" fill="#a7d948"/><path d="M21 40L40 55L59 36" fill="none"/>';
const flower=(x,y,r,color)=>`<g transform="translate(${x} ${y}) scale(${r})">${Array.from({length:7},(_,i)=>`<ellipse cy="-12" rx="8" ry="12" transform="rotate(${i*360/7})" fill="${color}"/>`).join('')}<circle r="10" fill="#ffbb36"/><circle cx="-3" cy="-3" r="3" fill="#fff2a9" stroke="none"/></g>`;
const shadow='<ellipse cx="40" cy="65" rx="31" ry="8" fill="#472613" opacity=".2" stroke="none"/>';
const marks={
  S:`<path fill="#ffe488" d="M8 56Q37 62 43 39Q51 22 64 33Q72 40 67 55Q77 63 59 68H24Q10 68 8 56Z"/>
     <path d="M49 32L46 18M62 31L68 16"/><circle cx="46" cy="17" r="4" fill="#253d31"/><circle cx="68" cy="15" r="4" fill="#253d31"/>
     <circle cx="28" cy="41" r="23" fill="var(--shell,#fa8544)"/><path d="M31 62Q4 53 16 34Q24 22 38 31Q49 41 38 48Q27 55 23 44Q22 37 30 38" fill="none" stroke="var(--spiral,#943f27)" stroke-width="5"/>
     <path d="M17 22Q6 10 18 6L31 18Q32 5 43 5Q45 20 29 23Z" fill="#a5d95d"/>
     <g class="face"><path d="M56 47Q60 51 64 46" fill="none"/><circle cx="53" cy="43" r="2"/><circle cx="64" cy="41" r="2"/><circle cx="51" cy="48" r="3" stroke="none" fill="#ff9771"/></g>`,
  W:`<path d="M32 45L36 67L46 59L51 40Z" fill="#f4dca1"/><path fill="#bb90ed" d="M39 53L8 40L22 34L12 16L34 27L40 7L49 29L69 15L60 35L74 43Z"/><path d="M40 51V29M25 36L40 51L55 36" fill="none"/>`,
  B:`${leaf}<path d="M40 54V25"/><path fill="#ff746e" d="M40 39Q17 33 22 10L33 18L40 6L48 18L58 10Q61 33 40 39Z"/><path fill="#bd603d" d="M21 51H59L54 72H26Z"/><rect x="17" y="46" width="46" height="11" rx="4" fill="#f19461"/><path d="M29 63H38" stroke="#ffd39c"/>`,
  F:leaf+flower(39,29,.99,'#ffe9ad')+flower(61,50,.55,'#ff9386'),
  '#':`<path fill="#727f69" d="M8 52L13 31L30 17L56 21L72 42L68 61Q41 76 12 62Z"/><path fill="#adb599" d="M13 31L30 17L56 21L63 32L39 48L19 46Z"/><path fill="#7ab653" d="M13 35Q11 17 26 17Q36 6 48 16Q61 12 64 30L43 26L38 34L27 29Z"/>${flower(25,20,.4,'#fff7ce')}`,
  R:`<path d="M6 54L16 32L34 27L59 32L73 59Q39 75 6 54" fill="#86957a"/><path d="M16 32L38 49L59 32L34 27Z" fill="#ced0a6"/><path d="M14 42Q2 18 11 14Q27 14 28 34Q22 7 39 4Q45 18 34 35" fill="#7bc05a"/>${flower(55,24,.54,'#fff1ce')}`,
  T:`<path d="M12 53L22 31L48 28L64 41L71 61Q38 74 12 53Z" fill="#77876c"/><path d="M23 45L40 53L63 41L51 30L26 29Z" fill="#a5be8a"/>${flower(26,24,.65,'#fff1ce')}${flower(52,18,.49,'#ffb697')}`,
  A:`<g transform="rotate(22 40 40)"><path d="M19 31Q16 62 40 72Q65 63 61 31Z" fill="#cb7537"/><path d="M40 22Q36 11 44 7" stroke-width="7"/><rect x="12" y="19" width="56" height="22" rx="11" fill="#8f4d32"/><path d="M18 26L27 35L36 26L45 35L54 26L61 33" fill="none" stroke="#f2b469"/><path d="M28 48L31 56" stroke="#ffc078" stroke-width="5"/></g>`,
  D:'<path fill="#57d6f4" d="M40 6Q88 66 40 70Q-8 66 40 6Z"/><path d="M26 48L34 35" stroke="#edffff" stroke-width="7"/>',
  '~':'<path d="M6 28Q21 15 40 28T74 28M6 48Q21 35 40 48T74 48" fill="none" stroke="#eafff9" stroke-width="7"/>',
  M:'<path d="M30 35L23 62Q40 76 57 62L50 35Z" fill="#fff0c4"/><path d="M8 39C16 -2 64 -2 72 39Q40 53 8 39Z" fill="#f45c58"/><circle cx="30" cy="23" r="6" fill="white"/><circle cx="53" cy="30" r="5" fill="white"/><path d="M33 56H47M42 51L47 56L42 61" fill="none"/>',
  '+':leaf,
  '.':'<path d="M20 30h4m9 24h5m13-30h2" stroke="#9d5d38" opacity=".38" stroke-width="5"/>'
};
export const art=k=>`<svg aria-hidden="true" viewBox="0 0 80 80" stroke="#293e30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="#293e30">${k==='.'?'':shadow}${marks[k]}</svg>`;
