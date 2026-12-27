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
export function landscape(ranks,days,night,{season=0,habitat=0,rain=false,stamps=[]}={}){
  const hue=foliage[season];
  const gold=ranks.filter(n=>n===2).length;
  const grown=ranks.filter(Boolean).length;
  const description=`${grown} flower${grown===1?"":"s"}, ${gold} gold. ${seasons[season]} · ${habitats[habitat]} · ${night?"dusk":"day"}. ${gifts.filter(([n])=>gold>=n).map(g=>g[1]).join(', ')||'One golden bloom invites fireflies'}.`;
  return `<svg class="glade" viewBox="0 0 400 240" role="img" aria-label="${description}">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night?'#202450':['#75cee5','#54c8b6','#ffae77','#aacbdf'][season]}"/><stop offset=".6" stop-color="${night?'#a5789f':'#fff1b2'}"/></linearGradient></defs>
    <rect width="400" height="240" fill="url(#sky)"/>
    ${gold>=40?'<path d="M0 48Q90-18 171 33T400 11" stroke="#7affa9" opacity=".7" fill="none" stroke-width="22"/>':''}
    <circle cx="310" cy="50" r="25" fill="#ffeb96"/>
    ${night?'<circle cx="321" cy="42" r="21" fill="#514377"/>':''}
    ${points(Math.min(14,days),j=>star(15+j*27,10+j*17%36,3))}
    <path fill="${hills[season]}" d="M0 61Q80 41 170 95Q295 44 400 59V240H0"/>
    <path fill="#306264" d="M0 104Q120 66 215 107Q330 77 400 95V240H0"/>
    ${points(10,j=>`<path transform="translate(${j*48-20} ${94-j%3*9})" fill="#184749" d="M-20 25L0-33L20 25Z"/>`)}
    <path fill="${night?'#22544b':'#478759'}" d="M0 120Q210 87 400 121V240H0"/>
    ${tree(24,119,hue,.88)}${tree(385,123,hue,.81)}
    ${habitat===0?'<ellipse cx="265" cy="111" rx="41" ry="9" fill="#5fc5d2"/><path fill="#27735b" d="M280 109a7 3 0 1 1 0 2l-6-1Z"/><path fill="#ffd1df" d="M274 109q-7-1-6-5l4 1 2-4 2 4 4-1q1 4-6 5"/><path class="ripples" d="M241 110h15m6 4h17" stroke="#ecffff" stroke-width="2"/>':tree(263,114,hue,.8)+tree(152,115,hue,.66)}
    ${gold>=10?`<path fill="#ffdaad" d="M44 114L53 54H85L94 114Z"/><path fill="#ac4d34" d="M42 61L69 37L96 61Z"/><path fill="#52403c" d="M62 114V94Q69 82 76 94V114Z"/>
      <g class="rotor">${points(4,j=>`<path transform="rotate(${45+90*j} 69 64)" fill="#fff4cd" stroke="#91492e" stroke-width="2" d="M69 64V26H81V51H69"/>`)}<circle cx="69" cy="64" r="5" fill="#a24c36"/></g>`:''}
    ${gold>=5?'<path stroke="#743f2d" stroke-width="4" fill="#bebc9e" d="M287 95V115H335V95ZM291 95V76H331V95"/><path fill="#f09160" d="M277 80L311 59L345 80Z"/><ellipse fill="#6ccdd4" cx="311" cy="95" rx="24" ry="5"/>':''}
    ${gold>=20?`<path stroke="#944b32" stroke-width="7" fill="none" d="M161 116V84C161 35 239 35 239 84V116"/>${points(5,j=>`<rect x="${161+j*17}" y="${58+(2-j)**2*4}" rx="4" width="10" height="16" fill="#ffd269" stroke="#af6136"/>`)}`:''}
    ${ranks.map((rank,i)=>sprig(i,rank)).join('')}
    ${visitors(stamps,night)}
    ${weather(season,rain)}
    ${points(Math.min(16,gold*2),j=>`<g class="fly" style="animation-delay:-${j*.43}s">${star(12+j*71%376,60+j*29%122,5)}</g>`)}
  </svg>`;
}

export const seasons=['Spring','Summer','Autumn','Winter'];
export const habitats=['Pond','Orchard'];
const foliage=['#faabb0','#93cc63','#f59447','#e0f2f8'];
const hills=['#668684','#528078','#bb7358','#8498b5'];
const stories=[
  'The first bees follow Pip’s trail. They sleep inside the flowers at dusk.',
  'A wren has tucked a mossy nest under the eaves.',
  'The rain has brought a little green frog. Look beside the well.',
  'A moth follows Pip’s lantern. It visits after sunset.',
  'An owl keeps watch above the meadow. The last light is for Pip.'
];
export function fieldNote(stamps,night,habitat){
  if(stamps.every(Boolean))return 'All five neighbors have come home. Pip leaves a light on for the next traveler.';
  if(stamps[3]&&night)return stories[3];
  if(stamps[2]&&habitat===0)return 'The frog found the pond. It sings when the rain begins.';
  const latest=stamps.lastIndexOf(true);
  return stories[latest]??'Pip has left a little room for visitors. Finish a chapter to welcome one.';
}
export function chapterNote(i){return stories[i]}
function tree(x,y,color,size){
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <path stroke="#6c4036" stroke-width="7" d="M0 0V-39M0-15L-16-36M0-21L16-38"/>
    <g fill="${color}" stroke="#523f46" stroke-width="1.6">
    <path d="M-19-27C-46-32-35-58-21-56C-19-81 17-83 20-58C49-55 34-22 15-28Q0-14-19-27"/></g>
    <path stroke="#fff4cb" stroke-width="5" fill="none" stroke-linecap="round" d="M-15-53Q-12-66 0-66M-24-45L-26-42"/>
    <circle cx="12" cy="-37" r="4" fill="#fa6550"/><circle cx="-8" cy="-32" r="4" fill="#ffcf68"/>
  </g>`;
}
function visitors(stamps,night){
  const bee='<g class="visitor"><ellipse cx="0" cy="-6" rx="5" ry="7" fill="#f7f5ff"/><ellipse rx="10" ry="6" fill="#ffd559" stroke="#492634" stroke-width="2"/><path d="M-4-5V5M1-5V5" stroke="#492634" stroke-width="3"/><circle cx="6" cy="-1" r="1.5"/></g>';
  return [
    !night?`<g transform="translate(76 165)">${bee}</g><g transform="translate(274 195)">${bee}</g>`:'<g fill="#ffcf54" stroke="#50332c"><ellipse cx="102" cy="142" rx="6" ry="4"/><ellipse cx="116" cy="145" rx="6" ry="4"/></g>',
    '<g transform="translate(125 92)"><path fill="#c77849" stroke="#513430" stroke-width="2" d="M-19-8L-9-3Q-6-22 6-16Q14-14 11-6Q11 8-7 6Z"/><path fill="#ffcf61" d="M10-11L19-8L10-6"/><circle cx="6" cy="-12" r="2"/><path d="M-7-5Q1 5 5-3" fill="#f4b776"/></g>',
    '<g transform="translate(354 116)" fill="#8dd151" stroke="#244939" stroke-width="2"><path d="M-13 0Q-18-20-6-16L0-13Q17-23 12 0Z"/><path d="M-6-6Q0 0 6-6" fill="none"/><circle cx="-8" cy="-11" r="1"/><circle cx="7" cy="-11" r="1"/></g>',
    night?'<g transform="translate(216 46)"><g class="visitor"><path fill="#d6bcff" stroke="#473567" stroke-width="2" d="M0 0Q-23-23-13 0Q-12 14 0 4Q13 14 13 0Q22-21 0 0Z"/><path d="M0-5V7" stroke="#ffe69c" stroke-width="4"/></g></g>':'',
    '<g transform="translate(23 56)" stroke="#442931" stroke-width="2"><path d="M-12-13L0-8L12-13V4Q0 24-12 4Z" fill="#a26851"/><circle cx="-5" cy="-3" r="5" fill="#fff4cd"/><circle cx="5" cy="-3" r="5" fill="#fff4cd"/><path d="M-6-3H-4M4-3H6M0 2V5" stroke-width="3"/></g>'
  ].map((v,i)=>stamps[i]?v:'').join('');
}
function weather(season,rain){
  const snowy=season===3;
  if(!rain&&season===1)return '';
  return `<g class="shower" opacity=".75">${points(rain?26:9,i=>{
    const x=8+(i*83)%380,y=7+(i*43)%188;
    return rain&&!snowy?`<path d="M${x} ${y}l-3 8" stroke="#d9f6ff" stroke-width="1.6"/>`:
      `<ellipse cx="${x}" cy="${y}" rx="${snowy?2:3}" ry="2" fill="${foliage[season]}"/>`;
  })}</g>`;
}
