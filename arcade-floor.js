/* Arcade Floor — neon 2.5D walkable social lobby. */
(() => {
"use strict";
const GAMES=[
 {"name": "Brick Blitz", "href": "minigame/brick-blitz/index.html", "art": "assets/clubhouse/brick-blitz.webp", "desc": "Bounce the ball through 12 brick-breaking levels."},
 {"name": "Neon Pong", "href": "minigame/neon-pong/index.html", "art": "assets/clubhouse/neon-pong.webp", "desc": "Classic glowing paddle duel against an AI opponent. First to seven wins; touch, keyboard and mouse controls."},
 {"name": "Grass Snake", "href": "minigame/grass-snake/index.html", "art": "assets/clubhouse/grass-snake.webp", "desc": "Eat bugs, grow longer and avoid your tail."},
 {"name": "Claws vs. Paws", "href": "minigame/claws-vs-paws/index.html", "art": "images/retro-hub-claws-vs-paws.svg", "desc": "Lead a cat army against dog defenders. Unlock cat fighters, train your team, upgrade your squad, and battle bosses on the way to the castle."},
 {"name": "Cut the Cheese", "href": "minigame/Cut-the-Cheese/index.html", "art": "images/retro-hub-cut-the-cheese.svg", "desc": "Aim your cheese knife, bank shots off the walls, and match cheeses to clear the puzzle board. Watch for Parm Wheel power-ups!"},
 {"name": "Fallen Grid", "href": "minigame/Tide-Tetris/index.html", "art": "images/retro-hub-fallen-grid.svg", "desc": "Clear corrupted rows in a crumbling cyber grid and survive a 30-level falling-block challenge."},
 {"name": "Revive Nature", "href": "minigame/Revive-nature/revive-index.html", "art": "images/retro-hub-revive-nature.svg", "desc": "Reclaim damaged land, restore plants, manage resources, and expand your thriving ecosystem across different biomes."},
 {"name": "Rink Putt", "href": "minigame/hockey_shooter/index.html", "art": "images/hockey-thumb-card.webp", "desc": "Bank the puck into the goal on a mini rink."},
 {"name": "Hockey Gear Rush", "href": "minigame/hockey-gear-rush/index.html", "art": "images/hockeygear-card.webp", "desc": "Dig through a chaotic bedroom pile to find hockey gear before practice starts. Beat the clock or clean the room."},
 {"name": "Survive 2026", "href": "minigame/survive-2026/index.html", "art": "assets/clubhouse/survive-2026.webp", "desc": "Dodge hazards and keep moving through the chaos of 2026. Survive as long as you can."},
 {"name": "Acorn Ascent", "href": "minigame/acorn-ascent/index.html", "art": "images/acorn-ascent-gameplay-thumb.webp", "desc": "Grid-based shape puzzles • 10 levels."},
 {"name": "Bugged Out!", "href": "minigame/bugged-out/index.html", "art": "images/bugged-thumb-card.webp", "desc": "Pastel tower defense vs. waves of desert bugs."},
 {"name": "Coastline Cruiser", "href": "minigame/coastline-cruiser/cruiser.html", "art": "images/cruiser-thumbnail-card.webp", "desc": "Drive the coast, dodge obstacles, grab points."},
 {"name": "Lemon Pound Cake", "href": "minigame/pound_cake/index.html", "art": "assets/clubhouse/lemon-pound-cake-thumb.webp", "desc": "Build the lemon pound cake display until everybody double-takes. Reach 100% with the fewest uninterested passers."},
 {"name": "Wizard's Mana Forge", "href": "minigame/clickgame.html", "art": "assets/clubhouse/wizard-thumb.webp", "desc": "Fantasy clicker about channeling mana & upgrades."},
 {"name": "Whack-a-Bug", "href": "minigame/whackgame.html", "art": "assets/clubhouse/whack-thumb.webp", "desc": "Tap bugs to score in a 20-second round."},
 {"name": "Ferret Life (WIP)", "href": "minigame/ferret-life/index.html", "art": "images/ferret-thumb-card.webp", "desc": "Collect items and unlock rooms as a ferret."},
 {"name": "Inbox Hero", "href": "minigame/inbox-hero.html", "art": "assets/clubhouse/inbox-thumb.webp", "desc": "Approve, moderate, or trash messages — be the mod."},
 {"name": "Community Garden", "href": "minigame/community-garden.html", "art": "assets/clubhouse/garden-thumb.webp", "desc": "Grow a garden by making positive choices."}
];
const $=id=>document.getElementById(id);
const viewport=$("room-window"),world=$("room-world"),grid=$("cabinet-grid");
// Keep the shared account controls and auth listeners, compact only on this route.
const header=$("retro-arcade-header")?.shadowRoot;
if(header){
 const bar=header.querySelector(".bar");
 const brand=header.querySelector(".brand");
 const links=header.querySelector(".links");
 const menu=document.createElement("details");
 menu.className="club-menu";
 menu.innerHTML='<summary aria-label="Clubhouse menu">☰</summary><div class="choices"><button type="button">How to play</button></div>';
 const choices=menu.querySelector(".choices");
 choices.querySelector("button").onclick=()=>showSheet("help");
 const profile=links.querySelector(".profile-link");
 profile.textContent="Player HQ";
 const library=links.querySelector(".home-link");
 library.textContent="Traditional library";
 const settings=document.createElement("button");
 settings.type="button";
 settings.textContent="Settings";
 settings.onclick=()=>{$("settings-status").textContent="";showSheet("club-settings");};
 choices.prepend(profile);
 for(const [title,href] of [["Trophy Room","retro-player-profile.html#trophy-room"],["Leaderboards","retro-leaderboards.html"]]){
   const link=document.createElement("a");
   link.href=href;link.textContent=title;
   choices.append(link);
 }
 choices.append(settings,library,header.querySelector(".coffee"));
 links.querySelector(".share").textContent="Share";
 links.querySelectorAll(".nav-link,.share").forEach(el=>choices.append(el));
 choices.addEventListener("click",()=>{menu.open=false;});
 menu.onkeydown=e=>{if(e.key==="Escape"){menu.open=false;menu.querySelector("summary").focus();}};
 document.addEventListener("pointerdown",e=>{if(!e.composedPath().includes(menu))menu.open=false;});
 brand.innerHTML='<span aria-hidden="true">‹</span><b>ARCADE <em>CLUBHOUSE</em></b>';
 brand.setAttribute("aria-label","Back to Retro Game Hub");
 bar.append(menu);
 const style=document.createElement("style");
 style.textContent=`
 .bar{display:flex;align-items:center;gap:14px;padding:8px clamp(10px,3vw,44px);background:#0d1025;border:0;border-bottom:1px solid #394160;box-shadow:none}
 .brand{margin-right:auto;font:1000 20px/1 system-ui;letter-spacing:.4px;color:#fff}
 .brand span,.club-menu summary{width:44px;height:44px;display:grid;place-items:center;border-radius:14px;color:#acfff0;font:700 28px/1 system-ui;background:#1d223d}
 .brand b{font-weight:1000;font-style:italic}.brand em{color:#60f8dc}
 .player{flex:0 1 222px;gap:9px;padding:0}
 .avatar{width:44px;height:44px;border-color:#5bdbc8;border-radius:50%;background:#193046}
 .avatar img{max-height:100%;max-width:100%}
 .details{font-size:11px;gap:6px}.track{margin-top:3px;height:3px}.links{display:flex;flex:none;width:auto}
 .links :is(.login,.logout){border:1px solid #58dbc9;background:#143536;color:#adfff1;border-radius:14px;min-height:44px;font-weight:800;padding:0 16px;font-size:14px}
 .club-menu summary{list-style:none;font-size:21px;cursor:pointer;color:white}
 .club-menu summary::-webkit-details-marker{display:none}
 .choices{position:absolute;right:10px;top:100%;padding:12px;display:grid;gap:6px;width:min(260px,95vw);max-height:80dvh;overflow:auto;background:#11132c;border:1px solid #53547a;border-radius:16px}
 .choices :is(button,a){text-decoration:none;max-width:none;width:100%;display:flex;justify-content:center;align-items:center;background:#29294b;color:white;font:700 14px system-ui;min-height:44px;border:0;border-radius:10px;grid-area:auto;justify-self:stretch;cursor:pointer}
 :focus-visible{outline:3px solid #ffdc75;outline-offset:2px}
 @media(max-width:690px){.brand b{display:none}.bar{gap:6px;padding:8px}.brand{margin:0}.player{flex:1;gap:6px}.level{display:none}.name{font-size:13px}.details{overflow:hidden}#xp-total{overflow:hidden;text-overflow:ellipsis}.links :is(.login,.logout){padding:0 9px;font-size:13px}}
 `;
 header.append(style);
}
const avatar=$("floor-player"),avatarArt=$("floor-player-art");
const player={x:665,y:1115};
try{const saved=JSON.parse(sessionStorage.getItem("rgh-arcade-position")||"null");if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){player.x=clampStart(saved.x,45,1285);player.y=clampStart(saved.y,120,1155);}}catch(_){ }
function clampStart(v,min,max){return Math.min(max,Math.max(min,v));}
const bounds={w:1330,h:1200};
const SPEED=250,INTERACT_DISTANCE=78,keys=new Set();
const seats=[];let seatedAt=null;const tapIndicator=$("floor-tap-indicator");
let selected=null,autoTarget=null,last=performance.now(),active=true;
let account=null,lastAccountRequest=0;
let lastPositionSave=0;
const idleHint=$("floor-status").textContent;
const status=message=>{
 $("floor-status").textContent=message;
 $("floor-status").parentElement.classList.toggle("idle",message===idleHint);
};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

/* Lightweight grid routing: avoid cabinet bases and lounge furniture.
   All coordinates live in the room's logical world, so touch and keyboard
   use exactly the same collision boundaries across mobile and desktop. */
const NAV_STEP=34;
const WALK_MARGIN=12;
function blocked(x,y){
 if(x<42||x>bounds.w-42||y<118||y>bounds.h-42)return true;
 for(const c of cabinets){
  if(Math.abs(x-c.x)<66+WALK_MARGIN&&y>c.y-80-WALK_MARGIN&&y<c.y+WALK_MARGIN)return true;
 }
 // Couch footprints are solid, but nearby seats remain reachable.
 if(x>417&&x<607&&y>1016&&y<1098)return true;
 if(x>723&&x<913&&y>1016&&y<1098)return true;
 for(const tx of [325,1010])if(Math.abs(x-tx)<73&&Math.abs(y-1083)<42)return true;
 return false;
}
function nearestOpen(x,y){
 x=clamp(x,44,bounds.w-44);y=clamp(y,120,bounds.h-44);
 if(!blocked(x,y))return{x,y};
 for(let r=14;r<250;r+=14){
  for(let a=0;a<24;a++){
   const px=clamp(x+Math.cos(a*Math.PI/12)*r,44,bounds.w-44);
   const py=clamp(y+Math.sin(a*Math.PI/12)*r,120,bounds.h-44);
   if(!blocked(px,py))return{x:px,y:py};
  }
 }
 return {x:player.x,y:player.y};
}
function lineClear(a,b){
 const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2);
 for(let i=1;i<=n;i++){
  const t=i/n;
  if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;
 }
 return true;
}
function planRoute(from,to){
 if(lineClear(from,to))return [to];
 const step=NAV_STEP,cols=Math.floor(bounds.w/step)+1,rows=Math.floor(bounds.h/step)+1;
 const key=(x,y)=>y*cols+x;
 const node=p=>[clamp(Math.round(p.x/step),0,cols-1),clamp(Math.round(p.y/step),0,rows-1)];
 const a=node(from),start=key(...a);
 const queue=[a],parent=new Map([[start,null]]);
 let goal=null;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
 // Starting grid cell can overlap a collision edge; the exact player start is still valid.
 for(let i=0;i<queue.length;i++){
  const [cx,cy]=queue[i],here={x:cx*step,y:cy*step};
  if(lineClear(i===0?from:here,to)){goal=key(cx,cy);break;}
  for(const [dx,dy] of dirs){
   const nx=cx+dx,ny=cy+dy,k=key(nx,ny);
   if(nx<0||ny<0||nx>=cols||ny>=rows||parent.has(k)||blocked(nx*step,ny*step))continue;
   if(!i&&!lineClear(from,{x:nx*step,y:ny*step}))continue;
   if(dx&&dy&&(blocked((cx+dx)*step,cy*step)||blocked(cx*step,(cy+dy)*step)))continue;
   parent.set(k,key(cx,cy));queue.push([nx,ny]);
  }
 }
 if(goal===null)return null;
 const path=[];let k=goal;
 while(k!==start&&k!==null){
  path.push({x:k%cols*step,y:Math.floor(k/cols)*step});k=parent.get(k);
 }
 path.reverse();
 path.push(to);
 // Smooth out the jagged grid route only where a straight segment is clear.
 const smoothed=[];let cursor=from;
 for(let i=0;i<path.length;){
  let far=i;
  for(let j=i+1;j<path.length;j++){if(lineClear(cursor,path[j]))far=j;}
  smoothed.push(path[far]);cursor=path[far];i=far+1;
 }
 return smoothed;
}
function setDestination(target){
 const goal=nearestOpen(target.x,target.y);
 const path=planRoute(player,goal);
 if(!path){
  autoTarget=null;
  status("That spot is blocked. Try another part of the floor.");
  return false;
 }
 autoTarget={...goal,seat:target.seat,cabinet:target.cabinet,path};
 return true;
}
// Ground remains 1330 × 1200. Only the view and its inverse know about perspective.
// Mirror the left half of the hallway around the centre aisle. These monotone
// knots give the paired banks enough space without moving any collision boxes.
const logicalX=[0,116,144,234,299,325,349,416,482,515,665];
const hallwayX=[0,158,174,233,324,345,434,464,510,546,665];
function interpolate(value,from,to){
 const right=value>665;
 const x=right?bounds.w-value:value;
 let i=1;
 while(i<from.length-1&&x>from[i])i++;
 const t=(x-from[i-1])/(from[i]-from[i-1]);
 const result=to[i-1]+t*(to[i]-to[i-1]);
 return right?bounds.w-result:result;
}
let portrait=false,stretch=1;
const track=$("room-track"),fixtures=[];
// Stagger alternate rear cabinets into two rows. Each vertical line remains
// continuous and strictly increasing, joining the straight aisle at y=320.
function rearDepth(x){
 return 660-230*Math.cos((x-116)*Math.PI/183);
}
function project(x,y){
 if(!portrait)return {x,y:.89*y};
 const rear=rearDepth(x);
 const depth=y<=193?y*rear/193:y<320?rear+(y-193)*(1270-rear)/127:1270+(y-320)*3.1;
 return {x:interpolate(x,logicalX,hallwayX),y:depth*stretch};
}
function unproject(px,py){
 if(!portrait)return {x:px,y:py/.89};
 const x=interpolate(px,hallwayX,logicalX),depth=py/stretch,rear=rearDepth(x);
 const y=depth<=rear?193*depth/rear:depth<1270?193+127*(depth-rear)/(1270-rear):320+(depth-1270)/3.1;
 return {x,y};
}
function fixture(...args){
 fixtures.push(args);
 place(...args);
}
const camera={x:0,y:0,scale:1};
let zoom=1;
function place(node,x,y,offsetX=0,offsetY=0,depth=0){
 const point=project(x,y);
 node.style.transform="translate3d("+(point.x-offsetX)+"px,"+(point.y-offsetY)+"px,0)"+(portrait?" scale(var(--sprite,1))":"");
 node.style.zIndex=String(500+depth+Math.round(point.y));
}
function placeAvatar(node,x,y){place(node,x,y,45,116,90);}
const social=window.createFloorSocial?.(player,avatar,placeAvatar,{
 artwork:game=>directory.artwork(game),
 choose:game=>{
   $("privacy").close();
   directory.choose(game);
 }
});
world.style.setProperty("--plane","matrix(1,0,0,.89,0,0)");

function changeZoom(value){
 zoom=clamp(Math.round(value*10)/10,.7,1.8);
 $("fit").textContent=Math.round(zoom*100)+"%";
 $("in").disabled=zoom>=1.8;
 $("out").disabled=zoom<=.7;
 layoutScene();
}
$("in").onclick=()=>changeZoom(zoom+.2);
$("out").onclick=()=>changeZoom(zoom-.2);
$("fit").onclick=()=>changeZoom(1);
// Tabbing through projected objects must reveal even the ones outside a phone viewport.
world.addEventListener("focusin",event=>{
 const node=event.target;
 if(!node.matches(":focus-visible")||autoTarget)return;
 if(portrait){
   node.scrollIntoView({block:"nearest",inline:"nearest"});
   return;
 }
 const item=node.getBoundingClientRect(),view=viewport.getBoundingClientRect();
 const shift=(lo,hi,min,max)=>lo<min?min-lo:hi>max?max-hi:0;
 camera.x+=shift(item.left,item.right,view.left+6,view.right-6);
 camera.y+=shift(item.top,item.bottom,view.top+62,view.bottom-56);
 renderCamera();
});
world.addEventListener("focusout",()=>{if(!portrait)syncScene();});
function renderCamera(){
 world.style.transform="translate3d("+camera.x+"px,"+camera.y+"px,0) scale("+camera.scale+")";
}
function layoutScene(){
 const w=viewport.clientWidth;
 portrait=matchMedia("(max-width: 600px) and (orientation: portrait)").matches;
 viewport.classList.toggle("hallway",portrait);
 if(portrait){
   camera.x=0;
   camera.scale=w/bounds.w;
   camera.y=60+camera.scale*310;
   stretch=zoom<1?1+(zoom-1)*.32:zoom;
   const length=project(0,bounds.h).y;
   world.style.setProperty("--length",length+"px");
   world.style.setProperty("--actor",String(.72/camera.scale));
   track.style.height=(camera.y+camera.scale*(length+160)+12)+"px";
   renderCamera();
 }else{
   track.style.height="";
   viewport.scrollTop=0;
 }
 for(const args of fixtures)place(...args);
 syncScene();
}
function syncScene(){
 const now=performance.now();
 if(now-lastPositionSave>1400&&!blocked(player.x,player.y)){
   lastPositionSave=now;
   try{sessionStorage.setItem("rgh-arcade-position",JSON.stringify(player));}catch(_){}
 }
 placeAvatar(avatar,player.x,player.y);
 const w=viewport.clientWidth,h=viewport.clientHeight;
 const focus=project(player.x,player.y);
 if(portrait){
   // Native scrolling browses freely when idle. Walking brings the avatar
   // back into the clear band between the HUD and the movement controls.
   const foot=camera.y+focus.y*camera.scale;
   const margin=Math.min(h*.36,178);
   const next=clamp(viewport.scrollTop,foot-h+margin,foot-margin);
   if(Math.abs(next-viewport.scrollTop)>1)viewport.scrollTop=next;
   return;
 }
 const base=clamp(Math.min(w/(w<=600?902:1500),h/1590),.35,1);
 const scale=camera.scale=zoom*base;
 world.style.setProperty("--actor",String(Math.min(2,.78/base)));
 // Hold the wide view still until the player reaches the camera's safe margins.
 const marginX=Math.min(105,w*.205),marginY=Math.min(175,h*.39);
 camera.x=clamp(w/2-665*scale,marginX-focus.x*scale,w-marginX-focus.x*scale);
 camera.y=clamp(h/2-(w<=600?420:463)*scale,marginY-focus.y*scale,h-78-focus.y*scale);
 renderCamera();
}
function floorPoint(event){
 const rect=viewport.getBoundingClientRect();
 const x=(event.clientX-rect.left-camera.x)/camera.scale;
 const y=(event.clientY-rect.top+viewport.scrollTop-camera.y)/camera.scale;
 return unproject(x,y);
}
const preview=$("preview"),catalog=$("catalog");
const hues=["#ff5786","#34f1fa","#97ff57","#ffb82f","#f966ff","#907aff","#38ffcf"];
const cabinets=GAMES.map((g,i)=>{
 // Seven along the back, then two banks of paired cabinets around the aisle.
 const x=i<7?116+i*183:[144,349,981,1186][(i-7)%4];
 const y=i<7?193:432+Math.floor((i-7)/4)*240;
 const button=document.createElement("button");
 button.type="button";
 button.className="arcade-cabinet"+(i<7?"":x<665?" bank-left":" bank-right");
 if(i>=7&&Math.abs(x-665)>450)button.classList.add("outer");
 button.style.setProperty("--glow",hues[i%hues.length]);
 button.setAttribute("aria-label","Walk to "+g.name);
 button.title=g.name;
 button.innerHTML=`
   <span class="cabinet-shadow"></span>
   <span class="case"></span>
   <span class="face">
    <span class="marquee"></span>
    <span class="crt"><img alt="" draggable="false"></span>
    <span class="controls"><i></i><b></b></span>
    <span class="coin"></span>
   </span>`;
 const title=button.querySelector(".marquee");
 // Balance two-line labels without changing the accessible name or preview.
 const breaks=Array.from(g.name.matchAll(/ /g),m=>m.index);
 const split=breaks.sort((a,b)=>Math.abs(a-g.name.length/2)-Math.abs(b-g.name.length/2))[0];
 const lines=split?[g.name.slice(0,split),g.name.slice(split+1)]:[g.name];
 title.textContent=lines.join("\n");
 if(lines.some(line=>line.length>=9))title.classList.add("long");
 button.querySelector("img").src=g.art;
 fixture(button,x,y,90,218);
 const pool=document.createElement("i");pool.className="cabinet-pool";pool.style.setProperty("--glow",hues[i%hues.length]);pool.style.left=x+"px";pool.style.top=y+"px";world.querySelector(".tiles").append(pool);
 grid.append(button);
 const entry={...g,button,x,y,frontY:y+55};
 button.onclick=()=>approach(entry);
 return entry;
});
$("cabinet-count").textContent=cabinets.length;
const directory=window.createArcadeDirectory?.(cabinets,entry=>{
 if(entry.button){catalog.close();approach(entry);}
 else openPreview(entry);
});
if(!directory){
 // Keep cabinet navigation available if the optional catalog failed to load.
 $("game-count").textContent=cabinets.length;
 $("room-total").hidden=true;
 $("forget-games").hidden=true;
 $("catalog-title").textContent="Games · "+cabinets.length+" cabinets";
 for(const entry of cabinets){
   const button=document.createElement("button");
   button.textContent=entry.name;
   button.onclick=()=>{catalog.close();approach(entry);};
   $("game-list").append(button);
 }
}
if(blocked(player.x,player.y)){
 const open=nearestOpen(player.x,player.y);
 player.x=open.x;player.y=open.y;
}
function distance(p,cab){return Math.hypot(p.x-cab.x,p.y-cab.frontY);}
function nearestCabinet(){
 return cabinets.reduce((best,cab)=>distance(player,cab)<distance(player,best)?cab:best);
}
function cancelWalk(){
 autoTarget=null;
 selected?.button.classList.remove("is-selected");
 selected=null;
 $("cancel-walk").hidden=true;
 status(idleHint);
}
function approach(cab){
 leaveSeat();
 cancelWalk();
 keys.clear();
 if(!setDestination({x:cab.x,y:cab.frontY,cabinet:cab}))return;
 selected=cab;
 cab.button.classList.add("is-selected");
 $("cancel-walk").hidden=false;
 status("Walking to "+cab.name+"…");
}
let previewGame=null;
function showPreview(cab){
 if(!cab||distance(player,cab)>INTERACT_DISTANCE||document.querySelector("dialog[open]"))return;
 openPreview(cab);
}
function openPreview(cab){
 cancelWalk();
 keys.clear();
 previewGame=cab;
 $("game-title").textContent=cab.name;
 $("game-description").textContent=cab.desc;
 $("game-image").hidden=!cab.art;
 if(cab.art)$("game-image").src=cab.art;
 $("game-icon").hidden=!!cab.art;
 $("game-icon").textContent=cab.icon||"";
 $("cabinet-number").textContent=cab.button?"CABINET "+String(cabinets.indexOf(cab)+1).padStart(2,"0"):"GAME PREVIEW";
 $("playing-choice").hidden=!social?.sharing();
 $("playing-choice").querySelector("input").checked=false;
 preview.showModal();
}
preview.onclose=()=>{if(!preview.open)previewGame=null;};
$("play-button").onclick=async()=>{
 if(!preview.open||!previewGame)return;
 const game=previewGame;
 const button=$("play-button");
 const url=new URL(game.href,location.href);
 if($("playing-choice").querySelector("input").checked&&social?.sharing()){
   button.disabled=true;
   const token=await social.preparePlaying();
   button.disabled=false;
   if(!preview.open||previewGame!==game)return;
   if(token){
     try{sessionStorage.setItem("clubhouse-playing",JSON.stringify({token,url:url.pathname+url.search}));}catch{}
   }
 }
 directory?.opened(game.href);
 location.assign(url);
};
function leaveSeat(){
 if(!seatedAt)return;
 seatedAt.button.classList.remove("is-occupied");
 seatedAt=null;
 avatar.classList.remove("is-seated");
 $("stand-button").hidden=true;
 cancelWalk();
}
$("stand-button").onclick=leaveSeat;
$("cancel-walk").onclick=cancelWalk;
function showSheet(id){
 keys.clear();
 cancelWalk();
 $(id).showModal();
}
for(const button of document.querySelectorAll("[data-close]"))button.onclick=()=>button.closest("dialog").close();
$("games").onclick=()=>{showSheet("catalog");directory?.refresh();};
$("social-options").onclick=()=>{$("club-settings").close();showSheet("privacy");};
$("reset-view").onclick=()=>{changeZoom(1);$("club-settings").close();};
$("mode").onclick=()=>showSheet("privacy");
for(const [id,control] of [["friends","floor-friends"],["emotes","emote-open"]]){
 $(id).onclick=()=>{
   if($(control).hidden)return showSheet("privacy");
   cancelWalk();keys.clear();$(control).click();
 };
}
function arrive(){
 const goal=autoTarget;
 autoTarget=null;
 if(goal.seat){
   seatedAt=goal.seat;
   seatedAt.button.classList.add("is-occupied");
   avatar.classList.add("is-seated");
   $("stand-button").hidden=false;
   status("Relaxing at "+seatedAt.tableName);
 }else if(goal.cabinet&&goal.cabinet===selected){
   showPreview(goal.cabinet);
 }else cancelWalk();
}
function keyDirection(key){
 const k=key.toLowerCase();
 if(k==="arrowup"||k==="w")return"up";
 if(k==="arrowdown"||k==="s")return"down";
 if(k==="arrowleft"||k==="a")return"left";
 if(k==="arrowright"||k==="d")return"right";
 return null;
}
window.addEventListener("keydown",event=>{
 if(event.ctrlKey||event.metaKey||event.altKey||document.querySelector("dialog[open]")||event.target.closest?.("input,textarea,select,#retro-arcade-header"))return;
 const dir=keyDirection(event.key);
 if(dir){event.preventDefault();leaveSeat();if(autoTarget)cancelWalk();keys.add(dir);return;}
 if(event.key==="Escape"){cancelWalk();return;}
 if(event.key==="+"||event.key==="=")changeZoom(zoom+.2);
 if(event.key==="-")changeZoom(zoom-.2);
 if(event.key==="0")changeZoom(1);
 if(event.target.closest?.("button,a,.floor-peer")&&event.key==="Enter")return;
 if(["e","E","Enter"].includes(event.key)&&!event.repeat&&!autoTarget)showPreview(nearestCabinet());
});
window.addEventListener("keyup",event=>{const dir=keyDirection(event.key);if(dir)keys.delete(dir);});
window.addEventListener("blur",()=>{keys.clear();active=false;last=performance.now();});
window.addEventListener("focus",()=>{active=true;last=performance.now();});
window.addEventListener("resize",layoutScene,{passive:true});
document.addEventListener("visibilitychange",()=>{active=!document.hidden;keys.clear();last=performance.now();});
function step(now){
 social?.frame(now);
 const dt=clamp((now-last)/1000,0,.05);last=now;
 if(active&&!document.querySelector("dialog[open]")){
   let x=0,y=0;
   if(keys.has("left"))x--;if(keys.has("right"))x++;
   if(keys.has("up"))y--;if(keys.has("down"))y++;
   if(autoTarget && !x && !y){
     const waypoint=autoTarget.path?.[0]||autoTarget;
     const dx=waypoint.x-player.x,dy=waypoint.y-player.y;
     if(Math.hypot(dx,dy)>1.5){x=dx;y=dy;}else if(autoTarget.path?.length>1){autoTarget.path.shift();}else arrive();
   }
   avatar.classList.toggle("is-moving",!!(x||y));
   if(x||y){
     avatar.dataset.facing=Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up");
     const norm=Math.hypot(x,y);
     const waypoint=autoTarget?.path?.[0]||autoTarget;
     const move=Math.min(SPEED*dt,waypoint?Math.hypot(waypoint.x-player.x,waypoint.y-player.y):Infinity);
     const nx=clamp(player.x+x/norm*move,45,bounds.w-45);
     const ny=clamp(player.y+y/norm*move,120,bounds.h-45);
     if(!blocked(nx,ny)){
       player.x=nx;player.y=ny;
     }else{
       if(!blocked(nx,player.y))player.x=nx;
       if(!blocked(player.x,ny))player.y=ny;
     }
     syncScene();
   }
 }
 requestAnimationFrame(step);
}
function setAvatar(key,opts={},name="PLAYER 1"){
 try{
   const render=window.RetroHubAvatars?.render;
   if(typeof render==="function")avatarArt.innerHTML=render(key,opts);
   else avatarArt.innerHTML='<img src="assets/arcade-neon-robot.svg" alt="" width="75" height="91">';
 }catch(_){avatarArt.innerHTML='<img src="assets/arcade-neon-robot.svg" alt="" width="75" height="91">';}
 $("floor-player-name").textContent=(name||"PLAYER 1").slice(0,24);
}
async function fetchAvatar(){
 const client=window.retroArcadeSupabaseClient;
 if(!client)return;
 const request=++lastAccountRequest;
 try{
   const {data:identity,error:authError}=await client.auth.getUser();
   if(request!==lastAccountRequest)return;
   social?.identify(client,authError?null:identity?.user);
   if(authError||!identity?.user){account=null;setAvatar("chrome-byte");return;}
   account=identity.user.id;
   const [profile,equipped,inventory]=await Promise.all([
     client.from("profiles").select("username,avatar_key").eq("id",account).maybeSingle(),
     client.from("equipped_cosmetics").select("slot,cosmetic_id").eq("user_id",account),
     client.from("player_inventory").select("cosmetic_id").eq("user_id",account)
   ]);
   if(request!==lastAccountRequest||account!==identity.user.id)return;
   const owned=new Set((inventory.data||[]).map(x=>x.cosmetic_id));
   const gear={};
   for(const row of equipped.data||[]){
     if(owned.has(row.cosmetic_id)&&window.RetroGearWearables?.get(row.cosmetic_id)?.kind===row.slot)
       gear[row.slot]=row.cosmetic_id;
   }
   const eq=(equipped.data||[]).map(x=>x.cosmetic_id);
   setAvatar(profile.data?.avatar_key||"chrome-byte",{
     equippedShirt:eq.includes("shirt-acorn-ascent"),
     equippedHat:eq.includes("hat-cheese-wedge"),
     gearWearables:gear
   },profile.data?.username||"PLAYER 1");
 }catch(_){setAvatar("chrome-byte");}
}
window.addEventListener("retro-arcade-auth-ready",()=>{void fetchAvatar();});
window.addEventListener("retro-arcade-avatar-updated",()=>{void fetchAvatar();});
window.addEventListener("retro-arcade-xp-updated",()=>{void fetchAvatar();});
if(window.retroArcadeSupabaseClient)void fetchAvatar();

/* Furniture is generated from stable ids to allow future authenticated room/seat presence. */
const lounge=$("lounge-tables");
// Decorative layers share the same floor projection as their collision footprints.
function furnishing(kind,x,y,markup){
 const node=document.createElement("div");
 node.className=kind;
 node.setAttribute("aria-hidden","true");
 node.innerHTML=markup;
 fixture(node,x,y);
 lounge.append(node);
}
for(const x of [515,815]){
 furnishing(x<665?"sofa reverse":"sofa",x,1085,`<svg viewBox="0 0 224 172">
  <path d="M5 77L34 32 219 82 189 136Z" fill="#100c28" stroke="#100c28" stroke-width="10"/>
  <g transform="matrix(.95 .17 0 1.23 6 2)" stroke="#30134e" stroke-width="3" stroke-linejoin="round">
   <path d="M0 63 188 63 215 20V65L188 109H0Z" fill="#58228b"/>
   <path d="M0 63 188 63V109H0Z" fill="#2a1749"/>
   <path d="M8 100H181" stroke="#8964fa" stroke-width="4"/>
   <rect x="29" y="0" width="182" height="58" rx="12" fill="#d586ff"/>
   <path d="M39 8H202Q209 8 209 15V51H28V17Q28 8 39 8Z" fill="#9248cf"/>
   <path d="M88 9V54M149 9V54" stroke="#58268b"/>
   <path d="M34 44H206L184 79H11Z" fill="#b65eee"/>
   <path d="M11 79H184V92H11Z" fill="#7836af"/>
   <path d="M92 44 70 79V92M149 44 127 79V92" stroke="#672989"/>
   <path d="M1 56 24 23H41L18 56ZM167 56 190 23H210L186 56Z" fill="#ca7bff"/>
   <path d="M1 56H18V94H1ZM167 56H186V94H167Z" fill="#9841db"/>
   <path d="M186 56 210 23V62L186 94Z" fill="#582784"/>
   <path d="M43 17 78 24 73 53 36 47Z" fill="#ff64c0"/>
   <path d="M132 22 163 15 172 45 140 52Z" fill="#56e7eb"/>
   <path d="M47 29h6v-4h5v4h5v6h-5v5h-5v-5h-6ZM142 30h6v-5h8v5h6v9h-5v-4h-9v4h-6Z" fill="#3e2069" stroke="none"/>
  </g></svg>`);
}
for(const [x,y] of [[48,270],[1282,270],[48,766],[1282,766],[123,1120],[1207,1120],[458,1190],[872,1190]]){
 furnishing("palm",x,y,`<svg viewBox="0 0 124 165">
  <ellipse cx="62" cy="149" rx="54" ry="14" fill="#120b30" opacity=".55"/>
  <path d="M31 102H93L84 146Q62 161 40 146Z" fill="#7e4bb0" stroke="#272045" stroke-width="5"/>
  <path d="M34 107 41 143 57 147 55 110Z" fill="#be90ed"/>
  <ellipse cx="62" cy="102" rx="33" ry="11" fill="#10263b" stroke="#f7aafe" stroke-width="6"/>
  <g stroke="#124b57" stroke-width="2">
   <path d="M63 106Q46 25 71 3Q88 26 63 106" fill="#65f892"/>
   <path d="M63 105Q30 17 14 25Q21 76 63 105M64 105Q70 24 111 15Q109 61 64 105" fill="#1bca96"/>
   <path d="M62 109Q44 53 2 60Q21 94 62 109M62 109Q98 39 121 52Q100 95 62 109" fill="#57ecb9"/>
   <path d="M62 107Q37 75 8 114Q38 111 62 107M62 107Q100 74 116 115Q82 109 62 107" fill="#11a67a"/>
   <path d="M62 110Q40 58 44 33Q80 56 62 110M62 110Q68 46 91 50Q93 81 62 110" fill="#9cf16d"/>
  </g></svg>`);
}
for(const [tableId,x,y,label] of [["coffee-1",325,1083,"Coffee Table 1"],["coffee-2",1010,1083,"Coffee Table 2"]]){
 const table=document.createElement("div");table.className="lounge-table";fixture(table,x,y);
 const top=document.createElement("div");top.className="lounge-tabletop";
 table.append(top);
 for(const [seatId,dx,dy] of [["west",-91,0],["east",91,0]]){
  const b=document.createElement("button");b.type="button";b.className="lounge-seat";
  fixture(b,x+dx,y+dy,30,48);b.setAttribute("aria-label","Sit at "+label+", "+seatId+" seat");
  const seat={id:tableId+"-"+seatId,tableId,tableName:label,button:b,x:x+dx,y:y+dy};
  seats.push(seat);
  b.addEventListener("click",event=>{event.stopPropagation();leaveSeat();cancelWalk();keys.clear();setDestination({x:seat.x,y:seat.y,seat});status("Walking to "+label+"…");});
  lounge.append(b);
 }
 lounge.append(table);
}
viewport.addEventListener("pointerup",event=>{
 if(event.button!==0||!event.isPrimary||event.target.closest("button,a,.floor-peer"))return;
 const {x,y}=floorPoint(event);
 if(x<0||x>bounds.w||y<0||y>bounds.h)return;
 leaveSeat();cancelWalk();keys.clear();
 if(!setDestination({x,y}))return;
 place(tapIndicator,autoTarget.x,autoTarget.y,14,8);
 tapIndicator.classList.remove("is-active");void tapIndicator.offsetWidth;tapIndicator.classList.add("is-active");
 status("Walking…");
});

setAvatar("chrome-byte");
layoutScene();
requestAnimationFrame(step);
})();