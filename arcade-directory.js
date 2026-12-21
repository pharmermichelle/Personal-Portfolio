/* The directory reads the same device-local preferences and UTC pick as the Hub. */
window.createArcadeDirectory = (cabinets,select)=>{
 "use strict";
 const games=window.RetroGameCatalog;
 if(!games?.length||!window.RetroPersonalLibrary)return null;
 const $=id=>document.getElementById(id);
 const catalog=$("catalog"),list=$("game-list"),pick=$("daily-pick");
 const search=$("find-game"),view=$("game-view"),genre=$("game-genre"),device=$("game-device");
 const library=window.RetroPersonalLibrary.createLibrary(games.map(game=>game.id));
 const byRoute=new Map(cabinets.map(cab=>[cab.href,cab]));
 const ordered=[...games].sort((a,b)=>Number(byRoute.has(b.href))-Number(byRoute.has(a.href)));
 const results=list.closest(".directory-body");
 const titleCase=label=>label[0].toUpperCase()+label.slice(1);
 for(const tag of [...new Set(games.flatMap(game=>game.genre))].sort()){
   genre.add(new Option(titleCase(tag),tag));
 }
 $("directory-tools").hidden=false;
 $("game-count").textContent=games.length;
 $("catalog-title").textContent="Games";
 $("games").setAttribute("aria-label","Games, "+games.length+" titles, "+cabinets.length+" cabinets");
 // Prototype inert placements only on the local test server.
 if(["localhost","127.0.0.1"].includes(location.hostname)){
   catalog.querySelector(".directory-ad").hidden=false;
 }
 function choose(game){
   select(byRoute.get(game.href)||{...game,name:game.title,art:game.img});
 }
 function artwork(game){
   const src=byRoute.get(game.href)?.art||game.img;
   const el=document.createElement(src?"img":"span");
   el.className="game-art";
   el.setAttribute("aria-hidden","true");
   if(src){el.alt="";el.src=src;}
   else el.textContent=game.icon;
   return el;
 }
 function label(title,detail){
   const text=document.createElement("span"),sub=document.createElement("small");
   sub.textContent=detail;
   text.append(title,sub);
   return text;
 }
 let timer;
 function spotlight(){
   clearTimeout(timer);
   const today=window.RetroDailySpotlight?.pick(games);
   pick.hidden=!today||!$("clear-filters").hidden;
   if(!today||!catalog.open)return;
   const game=today.game;
   const text=label(game.title,byRoute.has(game.href)?"Walk to cabinet →":"Preview game →");
   const kicker=document.createElement("strong");
   kicker.textContent="✦ Game of the day";
   text.prepend(kicker);
   pick.replaceChildren(artwork(game),text);
   pick.onclick=()=>choose(game);
   timer=setTimeout(spotlight,Math.max(1000,today.nextAt-Date.now()+100));
 }
 function render(){
   const saved=library.snapshot();
   const query=search.value.trim().toLowerCase();
   const recent=view.value==="recent";
   const source=recent?saved.recent.map(id=>games.find(g=>g.id===id)):ordered;
   const matches=source.filter(game=>
     (view.value!=="favorites"||saved.favorites.includes(game.id))&&
     (view.value!=="cabinets"||byRoute.has(game.href))&&
     (!genre.value||game.genre.includes(genre.value))&&
     (!device.value||game.platform.includes(device.value))&&
     game.title.toLowerCase().includes(query));
   $("clear-filters").hidden=!query&&view.value==="all"&&!genre.value&&!device.value;
   $("room-total").hidden=!$("clear-filters").hidden;
   $("result-count").textContent=$("room-total").hidden?matches.length+" of "+games.length+" games":games.length+" games";
   $("directory-note").textContent=saved.persistent?
     "Favorites and the last 12 games opened are saved in this browser.":"Browser storage unavailable. Changes may be temporary.";
   spotlight();
   list.replaceChildren();
   if(!matches.length){
     const message=document.createElement("p");
     message.textContent=view.value==="favorites"&&!saved.favorites.length?"Choose a star to save a favorite.":
       recent&&!saved.recent.length?"Games appear here after you press Play Now.":"No matches. Try another title or reset the filters.";
     list.append(message);
   }
   for(const game of matches){
     const row=document.createElement("div"),button=document.createElement("button"),star=document.createElement("button");
     const favorite=saved.favorites.includes(game.id);
     row.className="game-row";
     button.type=star.type="button";
     button.dataset.game=game.id;
     button.append(artwork(game),label(game.title,byRoute.has(game.href)?"Walk to cabinet":"Preview game"));
     button.onclick=()=>choose(game);
     star.dataset.star=game.id;
     star.setAttribute("aria-label","Favorite "+game.title);
     star.setAttribute("aria-pressed",String(favorite));
     star.textContent=favorite?"★":"☆";
     star.onclick=()=>{
       library.toggle(game.id);
       render();
       (list.querySelector('[data-star="'+game.id+'"]')||view).focus({preventScroll:true});
     };
     row.append(button,star);
     list.append(row);
   }
 }
 function filter(){
   render();
   results.scrollTop=0;
   list.parentElement.scrollTop=0;
 }
 search.oninput=filter;
 view.onchange=genre.onchange=device.onchange=filter;
 $("clear-filters").onclick=()=>{
   search.value=genre.value=device.value="";
   view.value="all";
   filter();
   search.focus();
 };
 $("forget-games").onclick=()=>{
   const saved=library.clearRecent();
   $("settings-status").textContent=saved.persistent?"Recently played cleared.":"Cleared for this visit only.";
 };
 catalog.addEventListener("close",()=>clearTimeout(timer));
 function reloadPreferences(){
   library.read();
   if(catalog.open)render();
 }
 window.addEventListener("storage",event=>{
   if(event.key===window.RetroPersonalLibrary.key||event.key===null)reloadPreferences();
 });
 window.addEventListener("pageshow",event=>{if(event.persisted)reloadPreferences();});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&catalog.open)spotlight();});
 return {
   refresh:render,
   artwork,
   choose,
   opened(href){
     const game=games.find(g=>g.href===href);
     if(game)library.opened(game.id);
   }
 };
};
