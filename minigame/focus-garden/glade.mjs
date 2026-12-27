// Each campaign bed owns one permanent planting spot. Journeys never spend blooms.
export const gifts=[[1,'Fireflies'],[5,'Wishing well'],[10,'Windmill'],[20,'Lantern arch'],[40,'Northern lights']];
export const shells=['Tangerine','Bluebell','Berry'];
const points=(n,paint)=>Array.from({length:n},(_,i)=>paint(i)).join('');
const star=(x,y,r)=>`<path fill="#fff5ac" d="M${x} ${y-r}l${r/3} ${r*.7} ${r*.7} ${r/3} -${r*.7} ${r/3} -${r/3} ${r*.7} -${r/3} -${r*.7} -${r*.7} -${r/3} ${r*.7} -${r/3}Z"/>`;
function sprig(i,rank){
  const x=19+i%10*39+(i%3)*4,y=146+Math.floor(i/10)*25+Math.sin(i*9)*5;
  const petals=rank===2?'#ffcf48':['#ffc3cf','#f5eaff','#91eafa','#ff957b','#e0b6ff'][i%5];
  return `<g transform="translate(${x} ${y})">
    <ellipse rx="12" ry="3" fill="#123e40" opacity=".48"/>
    <path fill="#a4d960" d="M0 0Q-10 0-11-9Q-2-9 0 0Q4-9 11-8Q10 0 0 0"/>
    ${rank?`<path d="M0 0V-17" stroke="#9bd777" stroke-width="3"/>
      <g transform="translate(0 -19)">${points(rank===2?8:5,j=>`<ellipse cy="-6" ry="5" rx="3.8" fill="${petals}" transform="rotate(${j*(rank===2?45:72)})"/>`)}
      <circle r="4" fill="${rank===2?'#a94c20':'#f49f24'}"/></g>`:''}
    ${rank===2?star(10,-27,4):''}</g>`;
}
export function landscape(ranks,days,night){
  const gold=ranks.filter(n=>n===2).length;
  const grown=ranks.filter(Boolean).length;
  const description=`${grown} flowers, ${gold} gold. ${gifts.filter(([n])=>gold>=n).map(g=>g[1]).join(', ')||'One golden bloom invites fireflies'}.`;
  return `<svg class="glade" viewBox="0 0 400 240" role="img" aria-label="${description}">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night?'#202450':'#7cd4d5'}"/><stop offset=".6" stop-color="${night?'#a5789f':'#fff1b2'}"/></linearGradient></defs>
    <rect width="400" height="240" fill="url(#sky)"/>
    ${gold>=40?'<path d="M0 48Q90-18 171 33T400 11" stroke="#7affa9" opacity=".7" fill="none" stroke-width="22"/>':''}
    <circle cx="310" cy="50" r="25" fill="#ffeb96"/>
    ${night?'<circle cx="321" cy="42" r="21" fill="#514377"/>':''}
    ${points(Math.min(14,days),j=>star(15+j*27,10+j*17%36,3))}
    <path fill="#527980" d="M0 61Q80 41 170 95Q295 44 400 59V240H0"/>
    <path fill="#306264" d="M0 104Q120 66 215 107Q330 77 400 95V240H0"/>
    ${points(10,j=>`<path transform="translate(${j*48-20} ${94-j%3*9})" fill="#184749" d="M-20 25L0-33L20 25Z"/>`)}
    <path fill="${night?'#22544b':'#478759'}" d="M0 120Q210 87 400 121V240H0"/>
    ${gold>=10?`<path fill="#ffdaad" d="M44 114L53 54H85L94 114Z"/><path fill="#ac4d34" d="M42 61L69 37L96 61Z"/><path fill="#52403c" d="M62 114V94Q69 82 76 94V114Z"/>
      <g class="rotor">${points(4,j=>`<path transform="rotate(${45+90*j} 69 64)" fill="#fff4cd" stroke="#91492e" stroke-width="2" d="M69 64V26H81V51H69"/>`)}<circle cx="69" cy="64" r="5" fill="#a24c36"/></g>`:''}
    ${gold>=5?'<path stroke="#743f2d" stroke-width="4" fill="#bebc9e" d="M287 95V115H335V95ZM291 95V76H331V95"/><path fill="#f09160" d="M277 80L311 59L345 80Z"/><ellipse fill="#6ccdd4" cx="311" cy="95" rx="24" ry="5"/>':''}
    ${gold>=20?`<path stroke="#944b32" stroke-width="7" fill="none" d="M161 116V84C161 35 239 35 239 84V116"/>${points(5,j=>`<rect x="${161+j*17}" y="${58+(2-j)**2*4}" rx="4" width="10" height="16" fill="#ffd269" stroke="#af6136"/>`)}`:''}
    ${ranks.map((rank,i)=>sprig(i,rank)).join('')}
    ${points(Math.min(16,gold*2),j=>`<g class="fly" style="animation-delay:-${j*.43}s">${star(12+j*71%376,60+j*29%122,5)}</g>`)}
  </svg>`;
}
