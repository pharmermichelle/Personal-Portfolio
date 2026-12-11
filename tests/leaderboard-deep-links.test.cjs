const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../retro-leaderboards.js"),"utf8");
async function boot(query){
 const elements=new Map(),calls=[],events=new Map();
 function element(id){
  if(!elements.has(id)){
   elements.set(id,{value:id==="leaderboard-metric"?"xp":"",options:[],listeners:{},textContent:"",
    replaceChildren(){this.options=[];this.value="";},
    append(o){this.options.push(o);if(this.options.length===1)this.value=o.value;},
    addEventListener(type,fn){this.listeners[type]=fn;}});
  }
  return elements.get(id);
 }
 const location=new URL("https://example.test/retro-leaderboards.html"+query);
 const client={
  auth:{getUser:async()=>({data:{user:null}}),onAuthStateChange(){}},
  from(){return {select(){return {eq:async()=>({data:[
   {game_id:"brick-blitz",display_name:"Brick Blitz",reward_type:"level"},
   {game_id:"grass-snake",display_name:"Grass Snake",reward_type:"run"},
   {game_id:"rink-putt",display_name:"Rink Putt",reward_type:"level"}]})}}}},
  async rpc(name,params){calls.push({name,...params});return {data:[]};}
 };
 let currentUrl=location.href;
 const window={location,history:{state:null,replaceState(_state,_title,url){currentUrl=url.href;}},retroArcadeSupabaseClient:client,addEventListener(n,f){events.set(n,f);}};
 vm.runInNewContext(source,{window,document:{getElementById:element},URL,URLSearchParams,Option:function(text,value){this.text=text;this.value=value;},setTimeout});
 await new Promise(resolve=>setImmediate(resolve));
 return {element,calls,url:()=>new URL(currentUrl)};
}
test("supported game and metric deep link filters the existing RPC",async()=>{
 const h=await boot("?game=rink-putt&metric=level");
 assert.equal(h.element("leaderboard-game").value,"rink-putt");
 assert.equal(h.element("leaderboard-metric").value,"level");
 assert.ok(h.calls.length);
 assert.ok(h.calls.every(c=>c.name==="arcade_leaderboard"&&c.p_game_id==="rink-putt"&&c.p_metric==="level"));
});
test("unknown game and metric cannot reach the RPC",async()=>{
 const h=await boot("?game=not-a-real-game&metric=score");
 assert.equal(h.element("leaderboard-metric").value,"xp");
 assert.equal(h.element("leaderboard-game").value,"");
 assert.ok(h.calls.every(c=>c.p_game_id===null&&c.p_metric==="xp"));
 assert.equal(h.url().searchParams.has("game"),false);
});
test("Snake metric uses only the canonical Snake game",async()=>{
 const h=await boot("?metric=snake_survival&game=rink-putt");
 assert.equal(h.element("leaderboard-game").value,"grass-snake");
 assert.equal(h.element("leaderboard-game").disabled,true);
 assert.ok(h.calls.every(c=>c.p_game_id==="grass-snake"&&c.p_metric==="snake_survival"));
});
test("changing the selection updates the shareable URL",async()=>{
 const h=await boot("?game=brick-blitz");
 const game=h.element("leaderboard-game");
 game.value="rink-putt";game.listeners.change();
 assert.equal(h.url().searchParams.get("game"),"rink-putt");
 assert.equal(h.calls.at(-1).p_game_id,"rink-putt");
});
