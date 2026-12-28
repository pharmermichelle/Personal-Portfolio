
"use strict";
const $=id=>document.getElementById(id), arena=$("arena"), mode= document.documentElement.dataset.classic || "coin";
const games={coin:["Heads or Tails","Call heads or tails before each of 10 independent coin flips. One point for each correct guess. Finish all 10 for 2 XP on your first game each UTC day, plus 1 XP for each point above your daily best on later games.",10],cards:["Higher or Lower","Guess whether the next card will rank higher or lower. Ace is high. Ties count as neither correct nor incorrect, but use a draw. Ten guesses per game.",10],rps:["Rock Paper Scissors","Choose rock, paper or scissors against an independent, uniformly random computer choice. One point per win across 10 rounds.",10],ttt:["Tic-Tac-Toe","You are X. Make a line of three before the computer. It makes a random legal move. One point per win across five boards.",5],cornhole:cornholeGame,dice:["Five Dice Challenge","Five rounds. Roll up to three times per round, tap dice to hold them, then choose one unused scoring category. No stakes or wagers.",5],memory:["Memory Match","Flip two cards to find eight matching pairs. Fewer attempts earn a higher final score.",8],four:["Four in a Row","Drop yellow discs into a column. Connect four horizontally, vertically or diagonally before the computer. Play five boards.",5],simon:["Simon Says","Repeat the growing color sequence. Clear ten rounds, then continue for a new personal best.",40],"2048":tileGame,mines:["Minesweeper","Clear all 54 safe squares on an 8×8 board with 10 mines. Your first reveal is safe. Use Flag mode to mark mines.",1],scramble:["Word Scramble","Unscramble five words. Three guesses per word; skip if stuck. One point for each correct word.",5],hangman:["Hangman","Guess letters to reveal five words. Six incorrect letters end each word. One point per solved word.",5],reaction:["Reaction Time","Wait for green, then tap as quickly as possible. Five attempts; early taps count as misses. Faster reactions score higher.",5]};
const game=Object.hasOwn(games,mode)?mode:"coin", [title,rules,max]=games[game];
const gameIds={coin:"heads-or-tails",cards:"higher-or-lower",rps:"rock-paper-scissors",ttt:"tic-tac-toe",cornhole:"backyard-cornhole",dice:"five-dice-challenge",memory:"memory-match",four:"four-in-a-row",simon:"simon-says","2048":"2048",mines:"minesweeper",scramble:"word-scramble",hangman:"hangman",reaction:"reaction-time"};
const headerSlot=document.querySelector("[data-retro-arcade-header-slot]");
const headerScript=document.createElement("script");headerScript.src="../../retro-arcade-header.js?v=20261212-cabinet-layout";headerScript.dataset.gameId=gameIds[game];headerScript.dataset.shareGame=game;headerScript.dataset.layout="scroll";
headerScript.addEventListener("error",()=>headerSlot.remove(),{once:true});
headerScript.addEventListener("load",()=>headerSlot.remove(),{once:true});
if(game==="simon")headerScript.addEventListener("load",()=>{
 const audio=document.createElement("script");
 audio.src="../../retro-arcade-audio.js?v=arcade-theme-1";
 audio.dataset.capability="simon-effects";
 document.head.append(audio);
},{once:true});
document.head.append(headerScript);
let rewardStart=null,rewardOwner=null,rewardEpoch=0,rewardBusyEpoch=-1,rewardTimer=0,rewardCompleted=false;
function xpMessage(t){$("xp-state").textContent=t}
let coinRunId=null,coinOwner=null,coinPendingGuess=null;
let coinPanel, coinRecordClient, coinRecordOwner, coinRecordRevision=0, coinRunXP=0;
async function refreshCoinRecord(){
 const revision=++coinRecordRevision,client=window.retroArcadeSupabaseClient;
 if(!coinPanel||!client)return;
 try{
  const {data:auth,error:authError}=await client.auth.getSession();
  if(revision!==coinRecordRevision)return;
  if(authError||!auth.session){coinPanel.update(null);return;}
  const {data,error}=await client.rpc("retro_coin_record");
  if(revision===coinRecordRevision)coinPanel.update(error?null:{...data,run_xp:coinRunXP});
 }catch{if(revision===coinRecordRevision)coinPanel.update(null);}
}
function connectCoinRecord(){
 const client=window.retroArcadeSupabaseClient;
 if(client&&coinRecordClient!==client){
  coinRecordClient=client;
  client.auth.onAuthStateChange((_event,session)=>{
   const owner=session?.user?.id;
   if(owner!==coinRecordOwner){
    coinRecordOwner=owner;coinRunXP=0;++coinRecordRevision;coinPanel?.update(null);
   }
   setTimeout(()=>void refreshCoinRecord(),0);
  });
 }
 void refreshCoinRecord();
}
if(game==="coin"){
 window.addEventListener("retro-arcade-auth-ready",connectCoinRecord);
 import("/minigame/retro-classics/progression-panel.js?v=2").then(({createProgressionPanel})=>{
  coinPanel=createProgressionPanel($("xp-state"),"Finish all 10 flips to earn 2 XP once per UTC day. After your first completed run, earn 1 XP for each point above today's account best.");
  coinPanel.update(null);
  connectCoinRecord();
 }).catch(()=>{});
}
function coinBegin(){coinRunId=crypto.randomUUID();coinOwner=null;coinPendingGuess=null;coinRunXP=0;void refreshCoinRecord();xpMessage("Sign in for 2 XP on your first completed game each UTC day, plus 1 XP per improvement point.")}
async function coinFlip(guess,seq,run){
 const client=window.retroArcadeSupabaseClient;
 if(!client)throw Error("Account connection unavailable; retry the flip.");
 if(run!==coinRunId)throw Error("Game changed");
 if(coinOwner==="guest")return randomInt(2);
 const {data,error}=await client.auth.getSession();if(error)throw error;
 if(run!==coinRunId)throw Error("Game changed");
 const owner=data?.session?.user?.id;
 if(!owner){if(coinOwner)throw Error("Sign back in to continue.");coinOwner="guest";xpMessage("Guest play — sign in before a new game to earn XP.");return randomInt(2)}
 if(coinOwner&&coinOwner!==owner)throw Error("Account changed; start a new game.");
 if(!coinOwner){const started=await client.rpc("retro_coin_daily_xp",{p_run_id:run,p_action:"start"});if(started.error)throw started.error;if(run!==coinRunId)throw Error("Game changed");if(started.data?.status!=="started")throw Error("Could not start XP session.");coinOwner=owner;const b=started.data.daily_best;xpMessage(b==null?(started.data.base_earned?"Daily XP already earned before this update; finish a game to establish today's best.":"Finish all 10 flips for 2 XP and establish today's best."):"Today's account best: "+b+"/10 • beat it for +1 XP per point.")}
 const res=await client.rpc("retro_coin_daily_xp",{p_run_id:run,p_action:"flip",p_seq:seq,p_guess:guess});if(res.error)throw res.error;if(run!==coinRunId)throw Error("Game changed");if(res.data?.status!=="ok"||![0,1].includes(res.data.hit))throw Error(res.data?.status==="day_changed"?"A new UTC day began. Start a new game.":res.data?.status||"Flip not confirmed");return res.data.hit;
}
async function coinComplete(){
 const run=coinRunId,token=rewardEpoch;if(rewardBusyEpoch===token)return;
 if(coinOwner==="guest"){xpMessage("Game complete. Sign in before your next game to earn XP.");return}
 rewardBusyEpoch=token;clearTimeout(rewardTimer);$("reset").disabled=true;
 try{const client=window.retroArcadeSupabaseClient;if(!client)throw Error("Account connection unavailable");const {data,error}=await client.auth.getSession();if(error)throw error;if(run!==coinRunId)return;if(!coinOwner||data?.session?.user?.id!==coinOwner)throw Error("Sign back in to bank your XP.");const res=await client.rpc("retro_coin_daily_xp",{p_run_id:run,p_action:"complete"});if(res.error)throw res.error;if(run!==coinRunId)return;
 if(res.data?.status==="too_soon"){xpMessage("Game complete! Banking XP after the 10-second minimum…");rewardTimer=setTimeout(()=>{if(run===coinRunId)void coinComplete()},10500);rewardRetry("Check XP now");return}
 if(res.data?.status==="day_changed"){xpMessage("A new UTC day began. Start a new game for today's XP.");$("reset").disabled=false;return}
 if(res.data?.status!=="complete")throw Error(res.data?.status||"XP not confirmed");const xp=res.data.awarded_xp||0;coinRunXP=xp;void refreshCoinRecord();xpMessage((xp?"★ +"+xp+" XP banked! ":"No additional XP this game. ")+"Today's account best: "+res.data.daily_best+"/10. Beat it for +1 XP per point.");window.dispatchEvent(new Event("retro-arcade-xp-updated"));$("reset").disabled=false;
 }catch(e){if(run===coinRunId){xpMessage("XP could not be saved. "+(e.message||"Please retry."));rewardRetry("Retry XP");$("reset").disabled=false;}}finally{if(rewardBusyEpoch===token)rewardBusyEpoch=-1}
}
let memoryProgress;
if(game==="memory"){
 import("/minigame/retro-classics/ledger-progression.js?v=2").then(({mountLedgerProgression})=>{
  memoryProgress=mountLedgerProgression($("xp-state"),{
   gameId:gameIds.memory,
   rules:"Finish all eight pairs to earn 2 XP once per UTC day. Account score records aren’t available. Device best is shown above the board."
  });
 }).catch(()=>{});
}
function rewardRetry(label){const b=document.createElement("button");b.textContent=label;b.addEventListener("click",()=>void completeReward());$("xp-state").append(" ",b)}
async function startReward(token=rewardEpoch){if(game==="cornhole"||game==="coin"||game==="simon")return null;const client=window.retroArcadeSupabaseClient;if(!client)return null;try{const {data,error}=await client.auth.getSession();if(error)throw error;if(token!==rewardEpoch)return null;const owner=data?.session?.user?.id;if(!owner){xpMessage("Sign in to earn 2 XP for your first completed game each UTC day.");return null}const res=await client.rpc("retro_classic_daily_xp",{p_game_id:gameIds[game],p_action:"start"});if(res.error)throw res.error;if(token!==rewardEpoch)return null;rewardOwner=owner;xpMessage(res.data.status==="already_awarded"?"Today's 2 XP already earned for this game. Play again for fun or a new best score.":"Finish all rounds to earn 2 XP once per UTC day. Score does not affect this reward.");return res.data.status}catch(e){if(token===rewardEpoch){console.warn("Classic XP start:",e?.code||e?.message);xpMessage("XP connection unavailable. You can still play.");}return null}}
function beginReward(){memoryProgress?.resetRun();rewardEpoch++;clearTimeout(rewardTimer);rewardOwner=null;rewardCompleted=false;rewardStart=startReward(rewardEpoch);if(game==="coin")coinBegin();if(game==="cornhole")xpMessage("Sign in to earn XP on new matches each day.")}
async function completeReward(){if(game==="coin")return coinComplete();const token=rewardEpoch;if(game==="cornhole"||game==="simon"||rewardBusyEpoch===token)return;rewardCompleted=true;rewardBusyEpoch=token;clearTimeout(rewardTimer);try{await rewardStart;if(token!==rewardEpoch)return;const client=window.retroArcadeSupabaseClient;if(!client){xpMessage("Connecting to your arcade account…");rewardRetry("Retry XP");return}if(!rewardOwner){rewardStart=startReward(token);await rewardStart}if(token!==rewardEpoch)return;const {data,error}=await client.auth.getSession();if(error)throw error;const owner=data?.session?.user?.id;if(!owner){xpMessage("Game complete. Sign in before your next game to earn XP.");return}if(!rewardOwner||owner!==rewardOwner){xpMessage("Could not verify your XP session. Retry or start a new game.");rewardRetry("Retry XP");return}const res=await client.rpc("retro_classic_daily_xp",{p_game_id:gameIds[game],p_action:"complete"});if(res.error)throw res.error;if(token!==rewardEpoch)return;const status=res.data?.status;if(status==="too_soon"){xpMessage("Game complete! Banking your XP after the 10-second minimum play time…");rewardTimer=setTimeout(()=>{if(token===rewardEpoch)void completeReward()},10500);rewardRetry("Check XP now");return}if(status==="start_required"){rewardStart=startReward(token);await rewardStart;if(token===rewardEpoch){xpMessage("Game complete. Reconnecting your reward session…");rewardTimer=setTimeout(()=>{if(token===rewardEpoch)void completeReward()},10500);rewardRetry("Check XP now")}return}if(status==="awarded"){memoryProgress?.confirmRun(owner,Number(res.data.awarded_xp)||0);xpMessage("★ +2 XP banked! Today's reward earned.");window.dispatchEvent(new Event("retro-arcade-xp-updated"));return}if(status==="already_awarded"){memoryProgress?.confirmRun(owner,0);xpMessage("Today's 2 XP already earned. Replays and higher scores do not grant more daily XP.");window.dispatchEvent(new Event("retro-arcade-xp-updated"));return}throw Error("Unexpected reward response")}catch(e){if(token===rewardEpoch){console.warn("Classic XP completion:",e?.code||e?.message);xpMessage("XP could not be saved. Please retry.");rewardRetry("Retry XP")}}finally{if(rewardBusyEpoch===token)rewardBusyEpoch=-1}}
window.addEventListener("retro-arcade-auth-ready",()=>{if(game==="cornhole"||game==="coin"||game==="simon"||rewardOwner)return;rewardStart=startReward(rewardEpoch);if(rewardCompleted)void completeReward()});
$("title").textContent=title;$("rules").textContent=rules;document.title=title+" | Retro Game Hub";
function randomInt(n){if(!Number.isInteger(n)||n<1||n>4294967296)throw Error("Invalid range");const a=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
let round=0,score=0,best=0,deck=[],current=null,board=[],done=false,aim=0,power=50,landing=null;
const key="retro-classics-preview-best-"+(game==="cornhole"?"cornhole-tournament-v1":game);try{best=Math.max(0,Number(localStorage.getItem(key))||0)}catch(_){}
function hud(){$("round").textContent=round+"/"+max;$("score").textContent=score;$("best").textContent=best}
function say(s){$("status").textContent=s}
function add(n,msg){score+=n;round++;if(score>best){best=score;try{localStorage.setItem(key,String(best))}catch(_){}}hud();say(msg+(round===max?" Game complete! Final score: "+score+".":""));if(round===max){window.portfolioAnalytics?.("game_complete",{game_id:gameIds[game]});void completeReward()}}
function button(label,fn,disabled=false){const b=document.createElement("button");b.textContent=label;b.disabled=disabled;b.addEventListener("click",fn);return b}
function face(text,cls="face"){const d=document.createElement("div");d.className=cls;d.textContent=text;arena.append(d);return d}
function actions(options){const d=document.createElement("div");d.className="actions";for(const [label,fn] of options)d.append(button(label,fn,round>=max));arena.append(d)}
function renderCoin(){
 arena.replaceChildren();const stage=document.createElement("div");stage.className="coin-stage";
 const token=document.createElement("div");token.className="coin-token";token.setAttribute("aria-hidden","true");
 token.innerHTML='<div class="coin-side"><small>RETRO ARCADE</small><svg viewBox="0 0 72 72"><path d="M49 14C40 3 20 8 16 24c-2 7 1 12-3 17l-4 5 9 3 1 8 14 1 2 8h24l-6-17c5-7 5-23-4-35Z"/><path d="M26 29h6M29 41h6" fill="none" stroke="#fff2b5" stroke-width="3" stroke-linecap="round"/></svg><b>HEADS</b></div><div class="coin-side coin-tail"><small>RETRO ARCADE</small><svg viewBox="0 0 72 72"><path d="M13 16h46v37H13z" rx="6"/><path d="M18 22h36v24H18z" fill="#d8a33f"/><path d="M28 53h16v8H28zM23 63h26" stroke-width="4"/><path d="M26 31h20M36 23v17" stroke="#794416" stroke-width="5"/></svg><b>TAILS</b></div>';
 stage.append(token);arena.append(stage);const resultLine=document.createElement("div");resultLine.className="coin-result";resultLine.textContent="Choose heads or tails";arena.append(resultLine);let flipping=false,angle=0;
 actions(["Heads","Tails"].map((v,i)=>[v,async()=>{if(flipping||round>=max||(coinPendingGuess!==null&&coinPendingGuess!==i))return;flipping=true;coinPendingGuess=i;const turnEpoch=epoch,run=coinRunId,buttons=Array.from(arena.querySelectorAll("button"));buttons.forEach(b=>b.disabled=true);resultLine.textContent="Flipping…";say("You called "+v+".");let hit;try{hit=await coinFlip(i,round+1,run)}catch(e){if(turnEpoch!==epoch||!token.isConnected)return;flipping=false;resultLine.textContent="Flip not confirmed";say((e.message||"Connection interrupted.")+" Retry "+v+" or start a new game.");buttons[i].disabled=false;return}if(turnEpoch!==epoch||!token.isConnected)return;coinPendingGuess=null;const result=["Heads","Tails"][hit];const target=angle+(hit===((angle/180)%2)?1080:1260);let settled=false;function settle(){if(settled||turnEpoch!==epoch||!token.isConnected)return;settled=true;angle=target;token.style.transform="rotateY("+angle+"deg)";resultLine.textContent=result.toUpperCase();add(Number(i===hit),result+"! "+(i===hit?"Correct.":"Not this time."));flipping=false;buttons.forEach(b=>b.disabled=round>=max)}if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof token.animate!=="function"){settle();return}const anim=token.animate([{transform:"translateY(0) rotateY("+angle+"deg)"},{transform:"translateY(-16px) rotateY("+(angle+(target-angle)/2)+"deg)",offset:.5},{transform:"translateY(0) rotateY("+target+"deg)"}],{duration:1150,easing:"ease-in-out"});anim.finished.then(settle,settle);setTimeout(settle,1250)}]));
}
function cardText(c){return ["2","3","4","5","6","7","8","9","10","J","Q","K","A"][c.rank-2]+c.suit}
function renderCards(){arena.replaceChildren();const d=face(cardText(current),"face cardface"+("♥♦".includes(current.suit)?" red":""));actions([["Higher",()=>guess(1)],["Lower",()=>guess(-1)]]);function guess(dir){if(round>=max)return;const next=deck.pop(),diff=Math.sign(next.rank-current.rank);add(Number(diff===dir),cardText(current)+" → "+cardText(next)+". "+(diff===0?"Tie.":diff===dir?"Correct!":"Incorrect."));current=next;d.textContent=cardText(current);d.classList.toggle("red","♥♦".includes(current.suit));if(round===max)arena.querySelectorAll("button").forEach(b=>b.disabled=true)}}
function renderRps(){arena.replaceChildren();const labels=["Rock","Paper","Scissors"],icons=["✊","✋","✌️"],d=face("✊");actions(labels.map((v,i)=>[icons[i]+" "+v,()=>{if(round>=max)return;const ai=randomInt(3),win=(i-ai+3)%3===1;d.textContent=icons[i]+" vs "+icons[ai];add(Number(win),v+" vs "+labels[ai]+": "+(i===ai?"Tie.":win?"You win!":"Computer wins."));if(round===max)arena.querySelectorAll("button").forEach(b=>b.disabled=true)}]))}
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winner(){for(const [a,b,c] of lines)if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a];return board.every(Boolean)?"draw":null}
function conclude(w){done=true;add(Number(w==="X"),w==="draw"?"Draw.":w==="X"?"You win!":"Computer wins.")}
function renderBoard(){
  arena.replaceChildren();
  const grid=document.createElement("div");
  grid.className="board";
  board.forEach((v,i)=>{
    const b=button(v||"·",event=>{
      if(done||board[i]||round>=max)return;
      board[i]="X";
      let w=winner();
      if(w)conclude(w);
      else{
        const empty=board.map((v,i)=>v?null:i).filter(v=>v!==null);
        board[empty[randomInt(empty.length)]]="O";
        w=winner();
        if(w)conclude(w);
        else say("Your turn.");
      }
      renderBoard();
      // Rebuilding the grid removes the keyboard user's focused button.
      if(event.detail===0){
        const next=arena.querySelector(".board button:enabled, .actions button:enabled");
        (next||$("reset")).focus();
      }
    },done||!!v||round>=max);
    b.setAttribute("aria-label","Cell "+(i+1)+": "+(v||"empty"));
    grid.append(b);
  });
  arena.append(grid);
  if(done&&round<max)actions([["Next board",event=>{
    board=Array(9).fill("");
    done=false;
    say("Your turn.");
    renderBoard();
    if(event.detail===0)arena.querySelector(".board button").focus();
  }]]);
}
let cornPanel, cornRecordClient, cornRecordOwner, cornRecordRevision=0, cornRecordStage="";
async function refreshCornRecord(){
 const revision=++cornRecordRevision,client=window.retroArcadeSupabaseClient;
 if(!cornPanel||!client)return;
 try{
  const {data:auth,error:authError}=await client.auth.getSession();
  if(revision!==cornRecordRevision)return;
  const owner=auth?.session?.user?.id;
  if(authError)throw authError;
  if(!owner){cornPanel.update(null);cornRecordHint.textContent="Guest tournament. Sign in for account XP and personal records.";return;}
  const {data,error}=await client.rpc("retro_cornhole_record",{
   p_run_id:cornRunOwner===owner?cornRunId:null,
  });
  if(revision!==cornRecordRevision)return;
  if(error||!data)throw error||new Error("Missing tournament record");
  const wins=value=>value==null?null:value+" / 5 wins";
  cornPanel.update({...data,daily_best:wins(data.daily_best),lifetime_best:wins(data.lifetime_best)});
  const next=data.next_stage==null?"All opponents have been attempted today.":
    "Next unplayed opponent today: "+cornOpponents[data.next_stage-1].name+".";
  cornRecordHint.textContent=next+(data.daily_best===5?
    " Today’s best is a championship. Eligible matches can still earn point XP.":
    " Finish with a higher placement for bonus XP.");
 }catch{if(revision===cornRecordRevision){cornPanel.update(null);cornRecordHint.textContent="Account records could not be confirmed.";}}
}
let cornRecordHint;
function connectCornRecord(){
 const client=window.retroArcadeSupabaseClient;
 if(client&&cornRecordClient!==client){
  cornRecordClient=client;
  client.auth.onAuthStateChange((_event,session)=>{
   const owner=session?.user?.id;
   if(owner!==cornRecordOwner){
    cornRecordOwner=owner;++cornRecordRevision;cornPanel?.update(null);
    if(cornRecordHint)cornRecordHint.textContent="";
   }
   setTimeout(()=>void refreshCornRecord(),0);
  });
 }
 void refreshCornRecord();
}
if(game==="cornhole"){
 window.addEventListener("retro-arcade-auth-ready",connectCornRecord);
 import("/minigame/retro-classics/progression-panel.js?v=2").then(({createProgressionPanel})=>{
  const xp=$("xp-state");
  cornRecordHint=document.createElement("p");
  cornRecordHint.className="muted";
  xp.after(cornRecordHint);
  cornPanel=createProgressionPanel(cornRecordHint,"Best means matches won in one tournament. Your first attempt at each opponent each UTC day earns 1 XP per net point. Repeats earn no point XP. Improve your daily placement to reach the 2, 6, or 10 XP placement milestone. Tournament totals include XP already banked before resuming. The arcade header and profile show lifetime account XP.", { runLabel: "Tournament XP total" });
  cornPanel.update(null);
  connectCornRecord();
 }).catch(()=>{});
}
const cornOpponents=[{name:"Rookie Raccoon",hole:12,board:43},{name:"Backyard Bear",hole:20,board:48},{name:"Boardwalk Fox",hole:32,board:45},{name:"Tailgate Tiger",hole:43,board:42},{name:"Grandmaster Owl",hole:55,board:37}];
let tossPhase="aim",tossFrame=0,tossStart=0,tossToken=0,tossTimer=0,corn=null,cornLesson=-1,cornSeen=false,cornRunId=null,cornRunOwner=null,cornSeq=0,cornSessionXP=0,cornPending=null,cornHoles=0,cornLoading=false,cornAuthInitialized=false;
try{cornSeen=localStorage.getItem("retro-cornhole-tutorial-v1")==="yes"}catch(_){}
function cornholePower(ms,period){const t=((Math.max(0,ms)%period)/period)*2;return (t<=1?t:2-t)*100}
function cornAimAt(ms,period){return cornholePower(ms,period)*.9-45}
function cornAimLabel(angle){const n=Math.round(angle);return n===0?"Center":Math.abs(n)+"° "+(n<0?"left":"right")}
function cornholeResult(angle,strength){const y=(strength-35)/48,x=angle/30*(.85+.15*Math.max(0,y));const hole=Math.hypot(x/.17,(y-.78)/.075)<=1;const board=Math.abs(x)<=1&&y>=0&&y<=1;return {x,y,pts:hole?3:board?1:0}}
function cornNew(){return {wins:0,losses:0,match:1,end:1,side:0,player:0,ai:0,raw:[0,0],bags:[0,0],landed:[],turn:0,finished:false,champion:false,last:"",progress:null}}
function cornSettle(s){const before={wins:s.wins,losses:s.losses};if(s.bags[0]!==4||s.bags[1]!==4)throw Error("Incomplete end");const delta=s.raw[0]-s.raw[1];s.player+=Math.max(delta,0);s.ai+=Math.max(-delta,0);const summary=delta>0?"You gain "+delta+" points.":delta<0?"Opponent gains "+(-delta)+" points.":"Tied end — no points.";if(s.player>=21||s.ai>=21){const won=s.player>=21;if(won)s.wins++;else s.losses++;s.champion=s.wins>=cornOpponents.length;s.finished=s.champion||s.losses>=2;s.progress={...before,won,summary,match:s.match,player:s.player,ai:s.ai};return {matchOver:true,won,summary}}s.last=summary;return {matchOver:false,summary}}
function cornNextEnd(s){s.end++;s.side=1-s.side;s.raw=[0,0];s.bags=[0,0];s.landed=[];s.turn=0;s.last=""}
function cornNextMatch(s){s.match++;s.end=1;s.player=0;s.ai=0;s.raw=[0,0];s.bags=[0,0];s.landed=[];s.turn=0;s.side=0;s.progress=null;s.last=""}
function cornAICategory(tier,roll){const o=cornOpponents[Math.min(tier,cornOpponents.length-1)];return roll<o.hole?3:roll<o.hole+o.board?1:0}
function cornAIResult(tier,forced,runId,seq){const pts=forced??cornAICategory(tier,randomInt(100));let seed=2166136261;for(const ch of String(runId||"")+":"+String(seq||0))seed=Math.imul(seed^ch.charCodeAt(0),16777619);const visual=n=>{if(!runId)return randomInt(n);seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};if(pts===3)return {x:(visual(9)-4)/100,y:.78+(visual(7)-3)/100,pts};if(pts===1){const x=(visual(151)-75)/100,y=(visual(49)+12)/100;return {x,y,pts}}return visual(2)?{x:(visual(2)?1:-1)*(1.12+visual(25)/100),y:.2+visual(71)/100,pts}:{x:(visual(121)-60)/100,y:visual(2)?1.17:-.25,pts}}
function resetToss(){cornRecordStage="";cornRunId=crypto.randomUUID();cornRunOwner=null;cornSeq=0;cornSessionXP=0;cornPending=null;cancelAnimationFrame(tossFrame);clearTimeout(tossTimer);tossToken++;tossPhase="aim";corn=cornNew();cornLesson=cornSeen?-1:0;cornLoading=false;void refreshCornRecord()}
function cornHud(){const heads=document.querySelectorAll(".stats small");if(heads.length===3){heads[0].textContent="MATCH";heads[1].textContent="WINS";heads[2].textContent="BEST WINS"}$("round").textContent=corn.match;$("score").textContent=corn.wins;$("best").textContent=best}
function cornRemember(){score=corn.wins;if(score>best){best=score;try{localStorage.setItem(key,String(best))}catch(_){}}cornHud()}
function cornRecord(s,who,result){if(s.turn!==who||s.bags[who]>=4)throw Error("Illegal turn");s.bags[who]++;s.raw[who]+=result.pts;s.landed.push({...result,who});s.turn=1-who}
function cornFinish(){done=true;tossPhase="over";cornRemember();say(corn.champion?"Tournament champion! Five opponents defeated.":"Tournament over — two losses. You won "+corn.wins+" matches.");renderCornhole()}
async function cornSubmitThrow(angle,strength){const run=cornRunId,token=tossToken;const stale=()=>token!==tossToken||run!==cornRunId;const client=window.retroArcadeSupabaseClient;if(!client){if(cornRunOwner!=="guest")throw Error("Account connection unavailable — reload or retry");return null}const {data,error}=await client.auth.getSession();if(error)throw error;if(stale())throw Error("Tournament changed");const owner=data?.session?.user?.id;if(!owner){if(cornRunOwner&&cornRunOwner!=="guest")throw Error("Sign back in to continue");cornRunOwner="guest";return null}if(cornRunOwner==="guest")return null;if(cornRunOwner&&cornRunOwner!==owner)throw Error("Account changed; restart tournament");if(!cornRunOwner){if(corn.landed.length||corn.end!==1||corn.match!==1){cornRunOwner="guest";return null}const start=await client.rpc("cornhole_xp_start",{p_run_id:run});if(stale())throw Error("Tournament changed");if(start.error)throw start.error;if(start.data?.status!=="started"||start.data.seq!==0)throw Error("Start rejected — reload to recover tournament");cornRunOwner=owner}const response=await client.rpc("cornhole_xp_throw",{p_run_id:run,p_seq:cornSeq+1,p_angle:angle,p_power:strength});if(stale())throw Error("Tournament changed");if(response.error)throw response.error;if(response.data?.status!=="ok")throw Error(response.data?.status||"Throw rejected");cornSeq=response.data.seq;return response.data}
function cornCredit(res){if(!res)return;const points=res.points_xp||0,bonus=res.bonus_xp||0;const recordStage=res.xp_day+":"+res.xp_stage;if(res.match_over||points||bonus||recordStage!==cornRecordStage){cornRecordStage=recordStage;void refreshCornRecord();}cornSessionXP+=points+bonus;const stage=Number(res.xp_stage);const eligibility=res.xp_eligible===false?" • Match "+stage+" already played today — no point XP":res.xp_eligible===true?" • Match "+stage+" earns XP today":"";xpMessage("Tournament total: "+cornSessionXP+" XP"+eligibility+(points?" • +"+points+" point XP this end":"")+(bonus?" • +"+bonus+" placement XP just banked":"")+(res.new_rewards?.length?" • Wearable unlocked!":""));if(points||bonus||res.new_rewards?.length)window.dispatchEvent(new Event("retro-arcade-xp-updated"))}
function cornGuestSave(){if(cornRunOwner!=="guest")return;try{localStorage.setItem("retro-cornhole-guest-v2",JSON.stringify({state:corn,phase:tossPhase,holes:cornHoles}));localStorage.setItem("retro-cornhole-guest-holes",String(cornHoles))}catch(_){}}
function cornReplay(history,runId){const s=cornNew();let xp=0,phase="aim";for(const item of history){if(s.finished)throw Error("Invalid saved tournament");if(s.progress)cornNextMatch(s);else if(s.bags[0]===4)cornNextEnd(s);const res=item.result,land=cornholeResult(item.angle,item.power);land.pts=res.player_pts;cornRecord(s,0,land);cornRecord(s,1,cornAIResult(s.wins,res.cpu_pts,runId,item.seq));xp+=(res.points_xp||0)+(res.bonus_xp||0);if(s.bags[0]===4){const result=cornSettle(s);phase=s.finished?"over":result.matchOver?"match":"aim";if(!result.matchOver)cornNextEnd(s)}else phase="aim"}return {state:s,xp,phase}}
async function cornLoadAccount(){if(game!=="cornhole"||cornAuthInitialized||cornLoading)return;const client=window.retroArcadeSupabaseClient;if(!client)return;cornLoading=true;const token=tossToken;renderCornhole();try{const {data,error}=await client.auth.getSession();if(error)throw error;if(token!==tossToken)return;const owner=data?.session?.user?.id;if(owner){const res=await client.rpc("cornhole_resume");if(res.error)throw res.error;if(token!==tossToken)return;cornHoles=res.data.lifetime_holes||0;if(res.data.status==="ok"&&res.data.seq>0){const recovered=cornReplay(res.data.history,res.data.run_id);corn=recovered.state;tossPhase=recovered.phase;cornRunId=res.data.run_id;cornRunOwner=owner;cornSeq=res.data.seq;cornSessionXP=recovered.xp;cornLesson=-1;cornRemember();xpMessage("Tournament resumed • "+cornSessionXP+" XP already banked in this tournament")}else{cornRunOwner=null;xpMessage("1 XP per net point on new opponents today • daily placement bonuses");if(res.data.status==="legacy")say("Older tournament cannot be resumed; earned XP is retained.")}}else{cornRunOwner="guest";try{cornHoles=Number(localStorage.getItem("retro-cornhole-guest-holes")||0);const saved=JSON.parse(localStorage.getItem("retro-cornhole-guest-v2")||"null");if(saved?.state&&saved.state.bags?.length===2){corn=saved.state;tossPhase=saved.phase==="match"||saved.phase==="over"?saved.phase:"aim";cornLesson=-1;cornRemember();say("Guest tournament resumed.")}}catch(_){}xpMessage("Guest mode — sign in to earn account XP and wearables.")}cornAuthInitialized=true;void refreshCornRecord()}catch(e){if(token===tossToken){xpMessage("Could not load Cornhole save. Retry connection before playing.");say("Save connection unavailable.")}}finally{if(token===tossToken){cornLoading=false;renderCornhole()}}}
window.addEventListener("retro-arcade-auth-ready",()=>{if(game==="cornhole")void cornLoadAccount()});
function cornSchedule(fn,delay){const token=tossToken;clearTimeout(tossTimer);tossTimer=setTimeout(()=>{if(token===tossToken)fn()},delay)}
function cornPathPosition(wins,losses){return {col:Math.min(5,wins),row:losses?1:0}}
function cornBracketGeometry(wins,losses){return {x:wins>=5?472:36+wins*87,y:wins>=5?99:losses?139:51}}
function cornPath(s,animate=false){const p=document.createElement("div");p.className="corn-path";p.setAttribute("role","img");p.setAttribute("aria-label","Tournament bracket: "+s.wins+" wins, "+s.losses+" losses. "+(s.champion?"Champion":s.finished?"Eliminated":s.losses?"Lower route":"Upper route"));const pos=cornPathPosition(s.wins,s.losses);let links="",nodes="";
 function connector(d,active=false,dashed=false){links+='<path d="'+d+'" fill="none" stroke="'+(active?"#ffdd61":"#998bbd")+'" stroke-width="'+(active?2.8:1.5)+'" stroke-linejoin="round" '+(dashed?'stroke-dasharray="4 4"':'')+'/>'}
 for(let row=0;row<2;row++){const y=row?139:51;for(let col=0;col<4;col++){const x=36+col*87;connector("M"+(x+30)+" "+y+" H"+(x+57),row===pos.row&&col<pos.col)}connector("M414 "+y+" H434 V99 H442",s.champion&&row===pos.row)}
 for(let col=0;col<5;col++){const x=36+col*87;connector("M"+x+" 68 V122",s.losses>0&&col===Math.min(s.wins,4),true);connector("M"+x+" 156 V185",s.finished&&!s.champion&&col===s.wins,true)}
 connector("M36 185 H384",s.finished&&!s.champion,true);
 for(let row=0;row<2;row++){const y=row?139:51;for(let col=0;col<5;col++){const x=36+col*87,here=row===pos.row&&col===pos.col&&!s.finished,cleared=row===pos.row&&col<s.wins,out=s.finished&&!s.champion&&row===1&&col===s.wins;const fill=out?"#653143":here?"#554527":cleared?"#205d45":"#302551";nodes+='<rect x="'+(x-30)+'" y="'+(y-17)+'" width="60" height="34" rx="5" fill="'+fill+'" stroke="'+(here?"#ffdd61":out?"#f08492":cleared?"#7ad6ae":"#9786bd")+'" stroke-width="'+(here?2.6:1.2)+'"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="'+(here?"#ffdd61":"#ffffff")+'" font-size="13" font-weight="bold">'+(here?"YOU "+(col+1):out?"OUT":cleared?"✓ "+(col+1):"M"+(col+1))+'</text>'}}
 nodes+='<rect x="442" y="78" width="60" height="42" rx="6" fill="'+(s.champion?"#205d45":"#43345f")+'" stroke="'+(s.champion?"#ffdd61":"#998bbd")+'" stroke-width="2"/><text x="472" y="96" fill="#ffdd61" text-anchor="middle" font-size="12" font-weight="bold">CUP</text><text x="472" y="110" fill="#fff" text-anchor="middle" font-size="10">'+(s.champion?"YOU WIN":"5 WINS")+'</text><text x="210" y="201" fill="'+(s.finished&&!s.champion?"#ffadba":"#c8b8e5")+'" text-anchor="middle" font-size="13" font-weight="bold">SECOND LOSS = ELIMINATED</text>';
 let token="";if(animate&&s.progress){const old=cornBracketGeometry(s.progress.wins,s.progress.losses),next=cornBracketGeometry(s.wins,s.losses);let d="M"+old.x+" "+old.y;if(s.champion)d+=" H434 V99 H472";else if(s.finished)d+=" V185 H"+next.x;else if(old.x!==next.x||old.y!==next.y)d+=" H"+next.x+" V"+next.y;else d+=" h0";token='<circle class="corn-flow-token" r="5.5" fill="#ffdd61" stroke="#171335" stroke-width="1.5"><animateMotion dur=".85s" fill="freeze" path="'+d+'"/></circle>'}
 p.innerHTML='<svg viewBox="0 0 510 208" role="img" aria-label="Connected tournament bracket"><text x="6" y="16" fill="#e8ddff" font-size="14" font-weight="bold">UPPER • UNDEFEATED</text><text x="6" y="108" fill="#e8ddff" font-size="14" font-weight="bold">LOWER • ONE LOSS</text>'+links+'<rect x="170" y="81" width="105" height="15" rx="3" fill="#231b46"/><text x="222" y="92" text-anchor="middle" font-size="11" fill="#ffce8a">FIRST LOSS ↓</text>'+nodes+token+'</svg>';return p}
function cornMapPoint(result){return {x:Math.max(8,Math.min(142,75+30*result.x)),y:Math.max(9,Math.min(171,155-120*result.y))}}
function cornMinimap(s){const map=document.createElement("div");map.className="corn-minimap";map.setAttribute("role","img");const holes=[0,0];let dots="";for(const r of s.landed){if(r.pts===3){holes[r.who]++;continue}const p=cornMapPoint(r);const fill=r.who?"#79c7ff":"#ffe45a";dots+='<rect x="'+(p.x-4.5)+'" y="'+(p.y-4.5)+'" width="9" height="9" rx="2" fill="'+fill+'" stroke="#10291f" stroke-width="1.4"/>'}map.setAttribute("aria-label","Target board top view. Player bags "+s.bags[0]+", opponent bags "+s.bags[1]+", player holes "+holes[0]+", opponent holes "+holes[1]+". Yellow player, blue opponent.");map.innerHTML='<strong>Target board</strong><svg viewBox="0 0 150 180" aria-hidden="true"><rect x="1" y="1" width="148" height="178" rx="7" fill="#315b42"/><rect x="45" y="35" width="60" height="120" rx="4" fill="#ce9e68" stroke="#ffe1ae" stroke-width="2"/><circle cx="75" cy="61.4" r="7" fill="#15251e" stroke="#f9dca0" stroke-width="1.5"/>'+dots+(holes[0]?'<circle cx="66" cy="61.4" r="4" fill="#ffe45a" stroke="#10291f"/>':'')+(holes[1]?'<circle cx="84" cy="61.4" r="4" fill="#79c7ff" stroke="#10291f"/>':'')+'</svg><div class="corn-map-legend"><span class="you">YOU '+holes[0]+' H</span><span class="cpu">CPU '+holes[1]+' H</span></div>';return map}
const cornLessons=[
 ["Aim with timing","Tap the moving aim bar when the white marker reaches the gold center. The locked angle determines left or right.","aim"],
 ["Time the power","Then tap the curved power meter in the gold zone to release. You need good aim AND power for a hole.","power"],
 ["Four bags each","You and the CPU alternate throws. Hole = 3, board = 1, miss = 0. Check the corner mini-map for landed bags. After eight throws, only the difference in points is added to the higher scorer. Both players switch ends. First to 21 wins.","map"],
 ["Your tournament route","Win five matches against increasingly harder opponents. After each end you see your current route; after a match you move forward on a win, or down to the lower route after your first loss. Lose twice and the tournament ends. Earn 1 XP per point added to your score on the first attempt at each opponent each day. Replaying an opponent already attempted today earns no point XP. Five wins earns up to 10 daily placement XP, four wins up to 6, and three wins up to 2. Only improvements earn more. XP eligibility resets at midnight UTC; wearables and hole counts still track every game.","path"]
];
function renderCornLesson(){const lesson=cornLessons[cornLesson],wrap=document.createElement("div");wrap.className="corn-lesson";const progress=document.createElement("p");progress.className="corn-step-label";progress.textContent="HOW TO PLAY • "+(cornLesson+1)+"/"+cornLessons.length;wrap.append(progress);const h=document.createElement("h2");h.textContent=lesson[0];wrap.append(h);const body=document.createElement("p");body.textContent=lesson[1];wrap.append(body);
 const demo=document.createElement("div");demo.className="corn-lesson-demo";
 if(lesson[2]==="aim")demo.innerHTML='<svg viewBox="0 0 300 65" role="img" aria-label="Aim marker in center target"><rect x="12" y="12" width="276" height="20" rx="10" fill="#6d5d9c"/><rect x="135" y="12" width="30" height="20" rx="4" fill="#ffdd61"/><circle cx="150" cy="22" r="9" fill="#fff" stroke="#171335" stroke-width="2"/><text x="150" y="54" text-anchor="middle" fill="#fff" font-size="15">TAP IN THE CENTER</text></svg>';
 if(lesson[2]==="power")demo.innerHTML='<svg viewBox="0 0 300 100" role="img" aria-label="Power marker in gold zone"><path d="M20 84 Q150 -54 280 84" fill="none" stroke="#66548f" stroke-width="13" stroke-linecap="round"/><path d="M199 24.8 L218 33.8" fill="none" stroke="#ffdd61" stroke-width="13" stroke-linecap="round"/><circle cx="208" cy="29" r="8" fill="#fff" stroke="#171335" stroke-width="2"/></svg>';
 if(lesson[2]==="map"){const example=cornNew();example.bags=[2,2];example.landed=[{x:.45,y:.35,who:0,pts:1},{x:0,y:.78,who:0,pts:3},{x:-.45,y:.48,who:1,pts:1},{x:1.2,y:.5,who:1,pts:0}];const mini=cornMinimap(example);mini.style.position="relative";mini.style.width="150px";mini.style.margin="auto";demo.append(mini)}
 if(lesson[2]==="path")demo.append(cornPath(cornNew()));wrap.append(demo);
 const buttons=document.createElement("div");buttons.className="actions";function close(){cornSeen=true;try{localStorage.setItem("retro-cornhole-tutorial-v1","yes")}catch(_){}cornLesson=-1;renderCornhole()}
 if(cornLesson>0)buttons.append(button("Back",()=>{cornLesson--;renderCornhole()}));buttons.append(button(cornLesson===cornLessons.length-1?"Let's play":"Next",()=>{if(cornLesson===cornLessons.length-1)close();else{cornLesson++;renderCornhole()}}));buttons.append(button("Skip",close));wrap.append(buttons);arena.append(wrap)}
function renderCornhole(){
 cancelAnimationFrame(tossFrame);arena.replaceChildren();document.body.classList.add("cornhole-mode");cornHud();if(!cornAuthInitialized||cornLoading){const msg=document.createElement("p");msg.textContent=cornLoading?"Loading tournament save…":"Connecting to arcade account…";arena.append(msg);if(!cornLoading)arena.append(button("Retry connection",()=>void cornLoadAccount()));return}if(cornLesson>=0){renderCornLesson();return}
 const o=cornOpponents[Math.min(corn.wins,cornOpponents.length-1)],top=document.createElement("div"),route=document.createElement("p");top.className="corn-topline";route.className="corn-compact";route.textContent=(corn.finished?"Tournament finished":o.name)+" • "+corn.losses+"/2 losses";top.append(route);
 const help=button("How to play",()=>{if(tossPhase!=="aim"&&tossPhase!=="match"&&tossPhase!=="over")return;cancelAnimationFrame(tossFrame);cornLesson=0;renderCornhole()},!["aim","match","over"].includes(tossPhase));help.className="corn-help-btn";top.append(help);arena.append(top);const achievements=document.createElement("p");achievements.className="corn-bags corn-compact";achievements.textContent="Lifetime holes: "+cornHoles+" • "+(cornRunOwner==="guest"?"Guest record · sign in for rewards":cornHoles>=25?"Bullseye Shorts unlocked":Math.min(cornHoles,25)+"/25 for Bullseye Shorts");arena.append(achievements);
 const showProgress=tossPhase==="match"||tossPhase==="over"||tossPhase==="pause"||tossPhase==="walk";
 if(showProgress){const summary=document.createElement("div");summary.className="corn-progress";const h=document.createElement("h2"),p=document.createElement("p");h.className="corn-step-marker";h.textContent=tossPhase==="over"?(corn.champion?"🏆 Tournament champion":"You have been eliminated"):tossPhase==="match"?(corn.progress?.won?"Match won — advance!":"Match lost — lower route"):"Round "+corn.end+" complete";p.textContent=corn.progress&&(tossPhase==="match"||tossPhase==="over")?"Final score "+corn.progress.player+"–"+corn.progress.ai:corn.last||"Switching ends";summary.append(h,p,cornPath(corn,tossPhase==="match"||tossPhase==="over"));arena.append(summary)}else{const details=document.createElement("details");details.className="corn-bracket-details";const title=document.createElement("summary");title.textContent="Bracket · "+corn.wins+"/5 wins · "+(corn.losses?"Lower":"Upper");details.append(title,cornPath(corn));const odds=document.createElement("p");odds.className="muted corn-compact";odds.textContent="CPU per bag: "+o.hole+"% hole · "+o.board+"% board · "+(100-o.hole-o.board)+"% miss";details.append(odds);arena.append(details)}
 const scores=document.createElement("div");scores.className="corn-score";scores.innerHTML='<div class="player">YOU<strong>'+corn.player+'</strong></div><div class="opponent">CPU<strong>'+corn.ai+'</strong></div>';arena.append(scores);
 const bags=document.createElement("p");bags.className="corn-bags corn-compact";bags.textContent= "Round "+corn.end+" • Bags: You "+corn.bags[0]+"/4 · CPU "+corn.bags[1]+"/4"+" • Round points "+corn.raw[0]+"–"+corn.raw[1];arena.append(bags);
 const court=document.createElement("div");court.className="corn-court";const canvas=document.createElement("canvas");canvas.width=700;canvas.height=500;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Cornhole court with two boards, yellow player and blue opponent");court.append(canvas,cornMinimap(corn));arena.append(court);const ctx=canvas.getContext("2d");
 const turnText=document.createElement("p");turnText.className="corn-turn corn-compact";turnText.textContent=tossPhase==="over"?"Tournament finished":tossPhase==="match"?"Match finished":tossPhase==="walk"?"Switching ends…":corn.turn===1?"Opponent throwing…":tossPhase==="timing"?"2. Time your power":"1. Time your aim";arena.append(turnText);
 function draw(cam=corn.side*Math.PI,walk=null,air=null){
 if(!ctx)return;const W=700,H=500,cs=Math.cos(cam),sn=Math.sin(cam);
 function rot(x,z){return {x:x*cs-z*sn,z:x*sn+z*cs}}
 function project(x,z,h=0){const r=rot(x,z),s=390/(2.6+r.z);return [W/2+r.x*s,260-r.z*148/(1+.19*r.z)-h*s,s]}
 function local(x,z,h=0,side=corn.side){const k=side?-1:1;return project(x*k,z*k,h)}
 function polygon(points,color,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
 function line(points,color,width=2){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function ellipse(p,rx,ry,color){ctx.beginPath();ctx.ellipse(p[0],p[1],Math.max(1,rx),Math.max(1,ry),0,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()}
 const grass=ctx.createLinearGradient(0,0,0,H);grass.addColorStop(0,"#82ac6c");grass.addColorStop(1,"#295d40");ctx.fillStyle=grass;ctx.fillRect(0,0,W,H);
 for(let z=-1.8;z<1.8;z+=.28)line([project(-2,z),project(2,z)],"#ffffff12",13);
 for(const x of [-.82,.82])line([project(x,-1.15),project(x,1.15)],"#e6e6ad",2);
 const drawables=[];
 function boardAt(sign){const p=(x,y,h)=>project(x*sign,(.55+.48*y)*sign,h);const h=y=>.025+.15*y;const q=[p(-.24,0,h(0)),p(.24,0,h(0)),p(.24,1,h(1)),p(-.24,1,h(1))];const base=[p(-.24,0,0),p(.24,0,0),p(.24,1,0),p(-.24,1,0)];polygon(base,"#263a2d");polygon([q[0],q[1],base[1],base[0]],"#8d552b","#5e3921");polygon([q[1],q[2],base[2],base[1]],"#7a4927");polygon([q[3],q[0],base[0],base[3]],"#7a4927");polygon(q,"#d3a06a","#f8d6a0");for(const x of [-.12,0,.12])line([p(x,0,h(0)+.001),p(x,1,h(1)+.001)],"#b17a4b",1);const hole=p(0,.78,h(.78)+.003);ellipse(hole,hole[2]*.041,hole[2]*.024,"#f2d5a4");ellipse(hole,hole[2]*.034,hole[2]*.019,"#253023")}
 for(const sign of [1,-1].sort((a,b)=>rot(0,b*.8).z-rot(0,a*.8).z))boardAt(sign);
 function bagAt(x,z,h,who){const p=local(x,z,h);ellipse(local(x,z,0),p[2]*.034,p[2]*.014,"#14261d66");ctx.fillStyle=who?"#66baff":"#ffdf55";ctx.strokeStyle=who?"#235982":"#8d5c17";ctx.lineWidth=2;const w=p[2]*.061;ctx.beginPath();ctx.roundRect(p[0]-w/2,p[1]-w*.36,w,w*.72,3);ctx.fill();ctx.stroke()}
 function figure(who,x,z){const p=project(x,z),s=p[2],color=who?"#64baff":"#ffdf55";ellipse(p,s*.10,s*.035,"#18352388");line([[p[0]-s*.035,p[1]-s*.19],[p[0]-s*.065,p[1]]],"#26334b",s*.04);line([[p[0]+s*.035,p[1]-s*.19],[p[0]+s*.065,p[1]]],"#26334b",s*.04);line([[p[0],p[1]-s*.18],[p[0],p[1]-s*.41]],color,s*.115);line([[p[0]-s*.085,p[1]-s*.36],[p[0]-s*.13,p[1]-s*.22]],color,s*.045);line([[p[0]+s*.085,p[1]-s*.36],[p[0]+s*.12,p[1]-s*.28]],color,s*.045);ellipse([p[0],p[1]-s*.49],s*.062,s*.071,"#e9b98b");ellipse([p[0],p[1]-s*.53],s*.076,s*.03,color);ctx.font="bold 16px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff";ctx.strokeStyle="#152c23";ctx.lineWidth=4;ctx.strokeText(who?"CPU":"YOU",p[0],p[1]+18);ctx.fillText(who?"CPU":"YOU",p[0],p[1]+18)}
 for(let who=0;who<2;who++){const k=corn.side?-1:1,xx=who?.51:-.51,zz=-.9;let wx=xx*k,wz=zz*k;if(walk!==null){const start=1-walk,end=walk;wx=xx*k*(start-end);wz=zz*k*(start-end);wx+=(who?1:-1)*.22*Math.sin(Math.PI*walk)}const X=wx,Z=wz;drawables.push({depth:rot(X,Z).z,fn:()=>figure(who,X,Z)})}
 if(walk===null)for(const r of corn.landed){if(r.pts===3)continue;const x=Math.max(-1.6,Math.min(1.6,r.x))*.24,z=.55+.48*Math.max(-.55,Math.min(1.5,r.y)),h=r.pts===1?.025+.15*r.y+.012:.008;const k=corn.side?-1:1;drawables.push({depth:rot(x*k,z*k).z-.02,fn:()=>bagAt(x,z,h,r.who)})}
 drawables.sort((a,b)=>b.depth-a.depth).forEach(e=>e.fn());
 if(walk===null&&!air&&corn.turn===0&&(tossPhase==="aim"||tossPhase==="timing")){const target=cornholeResult(aim,72.44);ctx.setLineDash([8,9]);line([local(-.51,-.9,.32),local(target.x*.24,.55+.48*.78,.16)],"#fff3b6",2);ctx.setLineDash([])}
 if(air)bagAt(air.x,air.z,air.h,air.who);
 }
 draw();
 const active=!corn.finished&&corn.turn===0&&(tossPhase==="aim"||tossPhase==="timing");
 if(tossPhase==="match"){const next=button(corn.progress?.won?"Next opponent":"Retry on lower route",()=>{if(corn.finished)return;cornNextMatch(corn);aim=0;tossPhase="aim";cornGuestSave();say("New match — first to 21.");renderCornhole()});next.className="primary toss-action";arena.append(next);return}
 if(tossPhase==="over")return;
 const aimMeter=button("",()=>{if(tossPhase==="aim"&&corn.turn===0)fire.click()},!active||tossPhase!=="aim");aimMeter.className="corn-aim-meter "+(tossPhase==="aim"&&active?"active":tossPhase==="timing"?"locked":"");aimMeter.setAttribute("aria-label","Stop moving aim marker in the center gold zone");aimMeter.innerHTML='<span id="corn-aim-label">Aim accuracy</span><svg viewBox="0 0 300 43" aria-hidden="true"><rect x="12" y="10" width="276" height="16" rx="8" fill="#6d5d9c"/><rect x="134.67" y="10" width="30.66" height="16" rx="4" fill="#ffdd61"/><path d="M150 7 V29" stroke="#171335" stroke-width="2"/><circle id="corn-aim-marker" cx="150" cy="18" r="8" fill="#fff" stroke="#171335" stroke-width="2"/><text x="12" y="41" fill="#fff" font-size="11">LEFT</text><text x="150" y="41" text-anchor="middle" fill="#fff" font-size="11">CENTER</text><text x="288" y="41" text-anchor="end" fill="#fff" font-size="11">RIGHT</text></svg>';arena.append(aimMeter);
 const aimMarker=aimMeter.querySelector("#corn-aim-marker"),aimLabel=aimMeter.querySelector("#corn-aim-label");
 const aimPeriod=Math.max(1500,2900-corn.wins*190-(corn.bags[0]*113)%340);
 function paintAim(value,locked=false){aimMarker.setAttribute("cx",12+276*(value+45)/90);aimLabel.textContent=(locked?"Aim locked: ":"Aim: ")+cornAimLabel(value)}
 paintAim(aim,tossPhase==="timing");
 const meter=document.createElement("div");meter.className="toss-meter"+(tossPhase==="timing"?" timing":"");meter.innerHTML='<svg viewBox="0 0 300 100" role="img" aria-label="Power timing arc with gold target zone"><path d="M20 84 Q150 -54 280 84" fill="none" stroke="#66548f" stroke-width="13" stroke-linecap="round"/><path id="corn-zone" fill="none" stroke="#ffdd61" stroke-width="13" stroke-linecap="round"/><circle id="corn-marker" cx="20" cy="84" r="8" fill="#fff" stroke="#171335" stroke-width="2"/><text x="15" y="99" fill="#fff" font-size="11">LOW</text><text x="251" y="99" fill="#fff" font-size="11">HIGH</text></svg><p id="corn-meter-label">'+(corn.turn===1?"Opponent's turn":tossPhase==="timing"?"Tap in the gold zone":"Power starts after aim is locked")+'</p>';arena.append(meter);meter.setAttribute("role","button");meter.setAttribute("tabindex",tossPhase==="timing"?"0":"-1");meter.setAttribute("aria-disabled",tossPhase==="timing"?"false":"true");meter.setAttribute("aria-label","Stop power marker and toss bag");meter.addEventListener("click",()=>{if(tossPhase==="timing")fire.click()});meter.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&tossPhase==="timing"){e.preventDefault();fire.click()}});
 const marker=meter.querySelector("#corn-marker"),meterLabel=meter.querySelector("#corn-meter-label");function arcPoint(v){const t=v/100;return [20+260*t,84-276*t*(1-t)]}const zone=Array.from({length:13},(_,i)=>arcPoint(68.84+i*7.2/12));meter.querySelector("#corn-zone").setAttribute("d",zone.map((p,i)=>(i?"L":"M")+p.join(" ")).join(" "));
 const period=Math.max(1350,2400-corn.wins*170-(corn.bags[0]*91)%310);function paintMeter(v){const [x,y]=arcPoint(v);marker.setAttribute("cx",x);marker.setAttribute("cy",y);meterLabel.textContent="Power: "+Math.round(v)+"%";}
 function swapEnds(){tossPhase="walk";const begin=performance.now(),token=tossToken,from=corn.side*Math.PI;turnText.textContent="Walking to the other board…";fire.disabled=true;aimMeter.disabled=true;fire.textContent="Switching ends…";function step(now){if(token!==tossToken)return;const t=Math.min(1,(now-begin)/1600),e=t*t*(3-2*t);draw(from+Math.PI*e,e);if(t<1)tossFrame=requestAnimationFrame(step);else{cornNextEnd(corn);tossPhase="aim";aim=0;cornGuestSave();renderCornhole();say("Other end — your throw.")}}tossFrame=requestAnimationFrame(step)}
 function afterThrow(who,result){cornRecord(corn,who,result);if(who===0&&result.pts===3){cornHoles=cornPending?.lifetime_holes??(cornHoles+1)}if(who===1&&cornPending?.new_rewards?.length){xpMessage("New wearable unlocked! Check your player profile.");window.dispatchEvent(new Event("retro-arcade-xp-updated"))}const msg=(who?"Opponent":"You")+": "+(result.pts===3?"in the hole! +3":result.pts===1?"on the board +1":"miss");if(corn.bags[0]===4&&corn.bags[1]===4){const outcome=cornSettle(corn);cornCredit(cornPending);cornPending=null;cornRemember();say(msg+" • "+outcome.summary);if(outcome.matchOver){if(corn.finished){tossPhase="over";cornGuestSave();cornFinish();return}tossPhase="match";cornGuestSave();say(outcome.won?"Match won! Advance to a harder opponent.":"Match lost. One more loss eliminates you.");renderCornhole();return}tossPhase="pause";if(cornRunOwner==="guest"){const checkpoint=JSON.parse(JSON.stringify(corn));cornNextEnd(checkpoint);try{localStorage.setItem("retro-cornhole-guest-v2",JSON.stringify({state:checkpoint,phase:"aim",holes:cornHoles}));localStorage.setItem("retro-cornhole-guest-holes",String(cornHoles))}catch(_){}}renderCornhole();cornSchedule(()=>{tossPhase="walk";renderCornhole()},1600);return}tossPhase=corn.turn===0?"aim":"cpu";if(who===1)cornGuestSave();renderCornhole();say(msg)}
 function fly(who,result){tossPhase="flight";cancelAnimationFrame(tossFrame);fire.disabled=true;aimMeter.disabled=true;help.disabled=true;meter.setAttribute("tabindex","-1");meter.setAttribute("aria-disabled","true");fire.textContent=who?"CPU throwing…":"Bag in the air…";const begin=performance.now(),token=tossToken,tx=Math.max(-1.6,Math.min(1.6,result.x))*.24,tz=.55+.48*Math.max(-.55,Math.min(1.5,result.y)),th=result.pts===0?0:.025+.15*result.y;function frame(now){if(token!==tossToken)return;const t=Math.min(1,(now-begin)/760),sx=who?.51:-.51;draw(undefined,null,{who,x:sx+(tx-sx)*t,z:-.9+(tz+.9)*t,h:.32*(1-t)+th*t+.72*4*t*(1-t)});if(t<1)tossFrame=requestAnimationFrame(frame);else afterThrow(who,result)}tossFrame=requestAnimationFrame(frame)}
 async function submitTimed(angle,strength){const token=tossToken,run=cornRunId;cancelAnimationFrame(tossFrame);tossPhase="submitting";fire.disabled=true;fire.textContent="Saving throw…";aimMeter.disabled=true;help.disabled=true;try{const result=await cornSubmitThrow(angle,strength);if(token!==tossToken||run!==cornRunId)return;cornPending=result;const landing=cornholeResult(angle,strength);if(result)landing.pts=result.player_pts;fly(0,landing)}catch(e){if(token!==tossToken)return;fire.textContent="Throw not confirmed";xpMessage("Throw not confirmed ("+(e.code||e.message||"connection error")+"). Retry or reload to recover the saved tournament.");if(!arena.querySelector(".corn-retry")){const retry=button("Retry saved throw",()=>{retry.remove();void submitTimed(angle,strength)});retry.className="primary corn-retry";arena.append(retry)}fire.disabled=true}}
 function startPowerSweep(){const token=tossToken;function tick(now){if(token!==tossToken||tossPhase!=="timing")return;paintMeter(cornholePower(now-tossStart,period));tossFrame=requestAnimationFrame(tick)}tossFrame=requestAnimationFrame(tick)}
 const fire=button(tossPhase==="timing"?"TOSS NOW!":active?"STOP AIM":"Opponent / end in progress",()=>{if(!active||corn.turn!==0)return;if(tossPhase==="aim"){aim=cornAimAt(performance.now()-tossStart,aimPeriod);tossPhase="timing";cancelAnimationFrame(tossFrame);tossStart=performance.now();aimMeter.disabled=true;aimMeter.className="corn-aim-meter locked";paintAim(aim,true);help.disabled=true;meter.className="toss-meter timing";meter.setAttribute("tabindex","0");meter.setAttribute("aria-disabled","false");turnText.textContent="2. Time your power";fire.textContent="TOSS NOW!";paintMeter(0);draw();say("Aim locked: "+cornAimLabel(aim)+". Now time your power in the gold zone.");startPowerSweep();return}if(tossPhase==="timing"){const strength=cornholePower(performance.now()-tossStart,period);paintMeter(strength);void submitTimed(aim,strength)}},!active);fire.className="primary toss-action";arena.append(fire);
 if(tossPhase==="aim"&&active){tossStart=performance.now();aim=cornAimAt(0,aimPeriod);paintAim(aim);draw();const token=tossToken;function sweep(now){if(token!==tossToken||tossPhase!=="aim"||corn.turn!==0)return;aim=cornAimAt(now-tossStart,aimPeriod);paintAim(aim);draw();tossFrame=requestAnimationFrame(sweep)}tossFrame=requestAnimationFrame(sweep)}
 else if(tossPhase==="timing")startPowerSweep()
 else if(tossPhase==="cpu")cornSchedule(()=>fly(1,cornAIResult(corn.wins,cornPending?.cpu_pts,cornPending?cornRunId:null,cornPending?.seq)),550);
 else if(tossPhase==="pause")turnText.textContent="End scored — changing sides…";else if(tossPhase==="walk")swapEnds();
}
let dice=[],held=[],rolls=0,used={},memoryCards=[],flipped=[],matched=[],moves=0,fourBoard=[];
const dieFaces=["⚀","⚁","⚂","⚃","⚄","⚅"];
function diceScores(d){
 const count=Array(7).fill(0);for(const v of d)count[v]++;
 const groups=count.slice(1).filter(Boolean).sort((a,b)=>b-a),sum=d.reduce((a,b)=>a+b,0),straight=count.slice(1,6).every(Boolean)||count.slice(2,7).every(Boolean);
 return {"Chance":sum,"Three of a kind":groups[0]>=3?sum:0,"Full house":groups[0]===3&&groups[1]===2?25:0,"Large straight":straight?40:0,"Five of a kind":groups[0]===5?50:0};
}
function resetDiceRound(){dice=Array(5).fill(0);held=Array(5).fill(false);rolls=0}
function renderDice(){
 arena.replaceChildren();const line=document.createElement("div");line.className="dice";
 dice.forEach((v,i)=>{const b=button(v?dieFaces[v-1]:"–",()=>{if(!rolls||rolls>=3||round>=max)return;held[i]=!held[i];renderDice()},!rolls||rolls>=3||round>=max);const hint=document.createElement("small");hint.textContent=held[i]?"HELD":"HOLD";b.append(hint);b.setAttribute("aria-pressed",String(held[i]));b.setAttribute("aria-label","Die "+(i+1)+": "+(v||"not rolled")+(held[i]?", held":""));line.append(b)});arena.append(line);
 const controls=document.createElement("div");controls.className="actions";controls.append(button("Roll ("+(3-rolls)+" left)",()=>{if(rolls>=3||round>=max)return;dice=dice.map((v,i)=>held[i]?v:randomInt(6)+1);rolls++;say("Choose a category or hold dice and roll again.");renderDice()},rolls>=3||round>=max||held.every(Boolean)));arena.append(controls);
 const category=document.createElement("div");category.className="categories";const scores=diceScores(dice);
 for(const [label,points] of Object.entries(scores)){const taken=Object.hasOwn(used,label),b=button("",()=>{if(round>=max||!rolls||Object.hasOwn(used,label))return;used[label]=points;add(points,label+": +"+points+" points.");if(round<max)resetDiceRound();renderDice()},taken||!rolls||round>=max);const name=document.createElement("span"),val=document.createElement("span");name.textContent=label;val.textContent=taken?used[label]+" saved":rolls?points+" pts":"—";b.append(name,val);category.append(b)}arena.append(category);
}
const symbols=["🍒","🚀","⭐","🍋","🎸","🐱","🦋","💎"];
function renderMemory(){
 arena.replaceChildren();const summary=document.createElement("div");summary.textContent="Attempts: "+moves;arena.append(summary);
 const grid=document.createElement("div");grid.className="board memory";
 memoryCards.forEach((symbol,i)=>{const found=matched.includes(i),show=found||flipped.includes(i),b=button(show?symbol:"?",()=>{if(round>=max||matched.includes(i)||flipped.includes(i)||flipped.length>=2)return;flipped.push(i);if(flipped.length===2){moves++;const [a,z]=flipped;if(memoryCards[a]===memoryCards[z]){matched.push(a,z);flipped=[];const last=round===max-1;add(last?Math.max(1,1000-25*moves):0,last?"All pairs found in "+moves+" attempts!":"Match found!")}else say("Not a match. Hide both cards to continue.")}else say("Choose a second card.");renderMemory()},found||show||flipped.length>=2||round>=max);b.setAttribute("aria-label","Card "+(i+1)+": "+(show?symbol:"hidden")+(found?", matched":""));if(found)b.classList.add("matched");grid.append(b)});arena.append(grid);
 if(flipped.length===2)actions([["Hide cards",()=>{flipped=[];say("Choose a card.");renderMemory()}]]);
}
function fourWinner(b){
 for(let r=0;r<6;r++)for(let col=0;col<7;col++){const v=b[r*7+col];if(!v)continue;for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){let ok=true;for(let k=1;k<4;k++){const y=r+dr*k,x=col+dc*k;if(y<0||y>=6||x<0||x>=7||b[y*7+x]!==v){ok=false;break}}if(ok)return v}}
 return b.every(Boolean)?"draw":null;
}
function dropIndex(b,col){for(let r=5;r>=0;r--)if(!b[r*7+col])return r*7+col;return -1}
function fourAI(b){const legal=Array.from({length:7},(_,i)=>dropIndex(b,i)).filter(i=>i>=0);if(!legal.length)return -1;for(const player of ["O","X"]){for(const i of legal){const trial=b.slice();trial[i]=player;if(fourWinner(trial)===player)return i}}return legal[randomInt(legal.length)]}
function renderFour(){
 arena.replaceChildren();const controls=document.createElement("div");controls.className="four-controls";for(let col=0;col<7;col++){const b=button("↓"+(col+1),()=>{if(done||round>=max)return;const i=dropIndex(fourBoard,col);if(i<0)return;fourBoard[i]="X";let w=fourWinner(fourBoard);if(!w){const ai=fourAI(fourBoard);if(ai>=0)fourBoard[ai]="O";w=fourWinner(fourBoard)}if(w)conclude(w);else say("Your turn.");renderFour()},done||round>=max||dropIndex(fourBoard,col)<0);b.setAttribute("aria-label","Drop disc in column "+(col+1));controls.append(b)}arena.append(controls);
 const grid=document.createElement("div");grid.className="four-board";grid.setAttribute("role","group");grid.setAttribute("aria-label","Four in a Row board");fourBoard.forEach((v,i)=>{const cell=document.createElement("div");cell.className="four-cell"+(v?" "+v.toLowerCase():"");cell.textContent=v||"";cell.setAttribute("aria-label","Row "+(Math.floor(i/7)+1)+", column "+(i%7+1)+": "+(v==="X"?"yellow":v==="O"?"pink":"empty"));grid.append(cell)});arena.append(grid);
 if(done&&round<max)actions([["Next board",()=>{fourBoard=Array(42).fill("");done=false;say("Your turn.");renderFour()}]]);
}
let simon=null;
let epoch=0,tiles=[],tileOver=false,mineSet=new Set(),revealed=new Set(),flags=new Set(),flagMode=false,mineOver=false,words=[],word="",scrambled="",guesses=0,lettersUsed=new Set(),wrong=0,reactionPhase="idle",reactionStart=0,reactionTimer=null;
const wordBank=["ARCADE","PLANET","PUZZLE","ROCKET","BANANA","GARDEN","TIGER","CASTLE","PENCIL","OCEAN","SOCCER","FOREST","TURTLE","PIXEL","COMET","GUITAR","RAINBOW","ORANGE","HARBOR","COOKIE"];
function finishSingle(points,msg){if(done)return;done=true;round=1;score=points;if(score>best){best=score;try{localStorage.setItem(key,String(best))}catch(_){}}hud();say(msg);window.portfolioAnalytics?.("game_complete",{game_id:gameIds[game]});void completeReward()}
function renderSimon(){simon?.reset()}
if(game==="simon"){
 xpMessage("Loading Simon progression…");
 import("/minigame/retro-classics/simon-progression.js?v=simon-effects").then(({createSimon})=>{
  simon=createSimon({arena,status:$("status"),xp:$("xp-state"),round:$("round"),score:$("score"),best:$("best"),randomInt});
 }).catch(()=>xpMessage("Simon could not load. Reload to retry."));
}
function mergeLine(a){const v=a.filter(Boolean),out=[];let gain=0;for(let i=0;i<v.length;i++){if(v[i]===v[i+1]){out.push(v[i]*2);gain+=v[i]*2;i++}else out.push(v[i])}while(out.length<4)out.push(0);return {out,gain}}
function slideTiles(b,dir){let next=b.slice(),gain=0;for(let i=0;i<4;i++){let ids=Array.from({length:4},(_,j)=>dir==="left"||dir==="right"?i*4+j:j*4+i);if(dir==="right"||dir==="down")ids.reverse();const m=mergeLine(ids.map(k=>b[k]));gain+=m.gain;ids.forEach((k,j)=>next[k]=m.out[j])}return {next,gain,changed:next.some((v,i)=>v!==b[i])}}
function spawnTile(){const empty=tiles.map((v,i)=>v? -1:i).filter(i=>i>=0);if(empty.length)tiles[empty[randomInt(empty.length)]]=randomInt(10)===0?4:2}

// 2048 manual checkpoint: local, account-scoped, single-use on resume.
// A checkpoint is convenience state only, never a reward receipt or server proof.
let tileSaveOwner, tileSaveClient, tileSaveRevision=0, tileMoved=false, tileSaveTransition=false, tileRunId=null;
function tileSaveKey(){return tileSaveTransition||tileSaveOwner===undefined?null:"retro-2048-checkpoint-v1:"+tileSaveOwner}
function validTileCheckpoint(v){
 return !!v&&v.version===1&&Array.isArray(v.tiles)&&v.tiles.length===16&&
 v.tiles.every(n=>Number.isInteger(n)&&(n===0||(n>=2&&n<=1024&&(n&(n-1))===0)))&&
 v.tiles.filter(Boolean).length>=2&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=1000000&&
 ["left","right","up","down"].some(d=>slideTiles(v.tiles,d).changed);
}
function readTileCheckpoint(){
 const k=tileSaveKey();if(!k)return {state:"waiting"};
 let raw;try{raw=localStorage.getItem(k)}catch(_){return {state:"unavailable"}}
 if(raw===null)return {state:"empty"};
 try{const data=JSON.parse(raw);return validTileCheckpoint(data)&&typeof data.runId==="string"&&data.runId.length>0&&data.runId.length<=80?{state:"ready",data}:{state:"invalid"}}catch(_){return {state:"invalid"}}
}
function tileSaveNotice(t){$("tile-save-status").textContent=t}
function updateTileSaveControls(){
 if(game!=="2048")return;
 const checkpoint=readTileCheckpoint();
 $("tile-save").disabled=done||!tileMoved||!validTileCheckpoint({version:1,tiles,score})||checkpoint.state==="waiting"||checkpoint.state==="unavailable";
 $("tile-resume").disabled=checkpoint.state!=="ready";
 return checkpoint.state;
}
function saveTileProgress(){
 if(game!=="2048"||done||!tileMoved)return;
 const k=tileSaveKey(),v={version:1,tiles:tiles.slice(),score,runId:tileRunId};if(!k||!validTileCheckpoint(v))return;
 const previous=readTileCheckpoint();
 if(previous.state==="unavailable"){tileSaveNotice("Device storage is unavailable.");return}
 if((previous.state==="ready"||previous.state==="invalid")&&!window.confirm("Replace your previous saved 2048 game?"))return;
 try{localStorage.setItem(k,JSON.stringify(v));tileSaveNotice("Progress saved on this device. Use Resume saved game when you return.");}
 catch(_){tileSaveNotice("Could not save progress. Your current game is still open.");}
 updateTileSaveControls();
}
function resumeTileProgress(){
 if(game!=="2048")return;
 const k=tileSaveKey(),saved=readTileCheckpoint();if(!k||saved.state!=="ready")return;
 if(tileMoved&&!done&&!window.confirm("Replace your current board with the saved game?"))return;
 try{localStorage.removeItem(k)}catch(_){tileSaveNotice("Could not open the saved game. Please try again.");return}
 if(done)beginReward();
 tiles=saved.data.tiles.slice();score=saved.data.score;round=0;done=false;tileMoved=true;tileRunId=saved.data.runId;
 // No XP is granted on restore; the existing daily completion flow stays unchanged.
 hud();say("Saved game resumed.");render2048();tileSaveNotice("Resumed. Save progress again before leaving.");
}
function clearCompletedTileCheckpoint(){
 const k=tileSaveKey(),saved=readTileCheckpoint();
 if(k&&saved.state==="ready"&&saved.data.runId===tileRunId){try{localStorage.removeItem(k);tileSaveNotice("Game complete. Its saved checkpoint was cleared.");}catch(_){tileSaveNotice("Game complete. Could not clear the saved checkpoint.");}}
}
function applyTileSaveOwner(owner){
 tileSaveTransition=false;
 const changed=tileSaveOwner!==undefined&&tileSaveOwner!==owner;
 tileSaveOwner=owner;
 if(changed){reset();say("Account changed. Start a new game or resume your own save.");}
 const state=updateTileSaveControls();
 tileSaveNotice(state==="ready"?"Saved game available on this device.":state==="invalid"?"Saved game is invalid. Play a new game and save to replace it.":state==="unavailable"?"Device storage is unavailable.":"Save manually before leaving. Saves stay in this browser.");
}
function connectTileSaveAuth(){
 if(game!=="2048")return;
 const client=window.retroArcadeSupabaseClient;if(!client||client===tileSaveClient)return;
 tileSaveClient=client;
 client.auth.onAuthStateChange((_event,session)=>{
  const owner=session?.user?.id||"guest",revision=++tileSaveRevision;
  if(tileSaveOwner!==owner){tileSaveTransition=true;$("tile-save").disabled=true;$("tile-resume").disabled=true;}
  setTimeout(()=>{if(revision===tileSaveRevision&&tileSaveClient===client)applyTileSaveOwner(owner)},0);
 });
 const revision=tileSaveRevision;
 client.auth.getSession().then(({data,error})=>{if(revision!==tileSaveRevision||tileSaveClient!==client)return;if(error)throw error;applyTileSaveOwner(data?.session?.user?.id||"guest")})
 .catch(()=>{if(revision===tileSaveRevision)tileSaveNotice("Account status unavailable. You can still play.");});
}
function initTileSave(){
 if(game!=="2048")return;
 $("tile-save-panel").hidden=false;
 $("tile-save").addEventListener("click",saveTileProgress);
 $("tile-resume").addEventListener("click",resumeTileProgress);
 window.addEventListener("retro-arcade-auth-ready",connectTileSaveAuth);
 connectTileSaveAuth();
 updateTileSaveControls();
}

function moveTile(dir){if(done)return;const m=slideTiles(tiles,dir);if(!m.changed)return;tileMoved=true;tiles=m.next;score+=m.gain;spawnTile();if(score>best){best=score;try{localStorage.setItem(key,String(best))}catch(_){}}hud();if(tiles.includes(2048)){clearCompletedTileCheckpoint();finishSingle(score,"2048 reached!")}else if(!["left","right","up","down"].some(d=>slideTiles(tiles,d).changed)){clearCompletedTileCheckpoint();finishSingle(score,"No moves left.")}else say("Keep merging tiles.");render2048()}
function render2048(){
 arena.classList.add("arena2048");
 arena.replaceChildren();
 const play=document.createElement("div");play.className="tile-play2048";
 const grid=document.createElement("div");grid.className="board grid2048";
 tiles.forEach(v=>{const d=document.createElement("div");d.className="tile2048";d.textContent=v||"";grid.append(d)});
 const controls=document.createElement("div");controls.className="actions tile-controls2048";
 for(const [label,dir] of [["← Left","left"],["↑ Up","up"],["↓ Down","down"],["→ Right","right"]])controls.append(button(label,()=>moveTile(dir),done));
 play.append(grid,controls);arena.append(play);updateTileSaveControls();
}
function neighbors(i){const r=Math.floor(i/8),col=i%8,a=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){let y=r+dr,x=col+dc;if((dr||dc)&&y>=0&&y<8&&x>=0&&x<8)a.push(y*8+x)}return a}
function placeMines(first){const safe=new Set([first,...neighbors(first)]);mineSet=new Set(shuffle(Array.from({length:64},(_,i)=>i).filter(i=>!safe.has(i))).slice(0,10))}
function mineCount(i){return neighbors(i).filter(j=>mineSet.has(j)).length}
function revealMine(i){if(done||flags.has(i)||revealed.has(i))return;if(!mineSet.size)placeMines(i);if(mineSet.has(i)){finishSingle(revealed.size,"Mine hit. Try again.");renderMines();return}const pending=[i];while(pending.length){const j=pending.pop();if(revealed.has(j)||flags.has(j)||mineSet.has(j))continue;revealed.add(j);if(!mineCount(j))pending.push(...neighbors(j))}score=revealed.size;hud();if(revealed.size===54)finishSingle(54,"All safe squares cleared!");else say(revealed.size+" of 54 safe squares found.");renderMines()}
function renderMines() {
  const focusedSquare = arena.contains(document.activeElement) ? document.activeElement.dataset.square : undefined;
  const focusedMode = document.activeElement.classList.contains("mine-mode");
  arena.replaceChildren();
  const toggle = button(flagMode ? "Mode: Flag 🚩" : "Mode: Reveal", () => {
    flagMode = !flagMode;
    renderMines();
  }, done);
  toggle.className = "mine-mode";
  toggle.setAttribute("aria-pressed", String(flagMode));
  arena.append(toggle);

  const grid = document.createElement("div");
  grid.className = "board mines";
  if (done) grid.dataset.result = revealed.size === 54 ? "cleared" : "mine";
  for (let i = 0; i < 64; i++) {
    const open = revealed.has(i);
    const mine = done && mineSet.has(i);
    const flagged = flags.has(i);
    const value = open ? mineCount(i) : 0;
    const label = mine ? "💣" : open ? value || "·" : flagged ? "🚩" : "?";
    const description = mine ? "Mine" : open ? value ? `${value} adjacent mines` : "Clear" : flagged ? "Flagged" : "Covered";
    const cell = button(String(label), () => {
      if (flagMode) {
        if (flags.has(i)) flags.delete(i);
        else if (flags.size < 10) flags.add(i);
        renderMines();
      } else {
        revealMine(i);
      }
    }, done || open);
    cell.dataset.cellState = mine ? "mine" : open ? "revealed" : flagged ? "flagged" : "covered";
    cell.dataset.square = String(i);
    cell.setAttribute("aria-label", `Square ${i + 1}: ${description}`);
    grid.append(cell);
  }
  arena.append(grid);

  const count = document.createElement("div");
  count.textContent = "Flags: " + flags.size + "/10";
  arena.append(count);

  if (focusedSquare !== undefined || focusedMode) {
    const priorCell = focusedSquare === undefined ? null : grid.children[Number(focusedSquare)];
    const next = done ? document.getElementById("reset")
      : priorCell && !priorCell.disabled ? priorCell
      : focusedMode ? toggle : grid.querySelector("button:not(:disabled)");
    next?.focus({ preventScroll: true });
  }
}
function nextWord(){word=words[round];guesses=0;lettersUsed=new Set();wrong=0;scrambled=word;for(let i=0;i<20&&scrambled===word;i++)scrambled=shuffle([...word]).join("");if(scrambled===word)scrambled=word.slice(1)+word[0]}
function finishWord(ok,msg,render){add(Number(ok),msg+" Word: "+word+".");if(round<max)nextWord();render()}
function renderScramble(){arena.replaceChildren();face(round===max?"✓":scrambled,"word");if(round>=max)return;const input=document.createElement("input");input.type="text";input.maxLength=20;input.autocomplete="off";input.setAttribute("aria-label","Your unscrambled word");input.placeholder="Type your answer";arena.append(input);const submit=()=>{if(round>=max)return;const v=input.value.trim().toUpperCase();if(!v){say("Enter a word first.");return}if(v===word){finishWord(true,"Correct!",renderScramble);return}guesses++;if(guesses>=3)finishWord(false,"No guesses left.",renderScramble);else{say("Try again. "+(3-guesses)+" guesses left.");input.value="";input.focus()}};input.addEventListener("keydown",e=>{if(e.key==="Enter")submit()});actions([["Submit",submit],["Skip",()=>finishWord(false,"Skipped.",renderScramble)]])}
function setupHangman(){
  const help = button("Help", () => guide.showModal());
  help.setAttribute("aria-haspopup","dialog");
  const heading = document.createElement("div");
  heading.className = "hm-title";
  $("title").before(heading);
  heading.append($("title"), help);
  const menu = document.createElement("details");
  menu.innerHTML = "<summary>Retro Classics</summary>";
  document.querySelector("main header span").replaceWith(menu);
  menu.append(document.querySelector("main .nav"));
  $("round").previousElementSibling.textContent = "PLAYED";

  const guide = document.createElement("dialog");
  guide.id = "hm-guide";
  guide.setAttribute("aria-labelledby","hm-intro");
  guide.innerHTML = `
    <h2 id="hm-intro">How to play Hangman</h2>
    <ol>
      <li>Tap a letter or type A–Z. Every match fills a tile.</li>
      <li>Each miss adds a line to the figure. Six mistakes end the word.</li>
      <li>Play five words. Earn one point for each word you solve.</li>
    </ol>
    <div class="actions"><button>Skip</button><button id="hm-play" autofocus>Play</button></div>`;
  $("arcade-gameplay").append(guide);
  const tutorialKey = "retro-hangman-guide-v1";
  function dismiss(){
    try { localStorage.setItem(tutorialKey,"seen"); } catch (_) { /* Session only. */ }
    guide.close();
    help.focus({preventScroll:true});
  }
  guide.querySelectorAll("button").forEach(control => control.addEventListener("click",dismiss));
  guide.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
  let seen = false;
  try { seen = localStorage.getItem(tutorialKey) === "seen"; } catch (_) {}
  if(!seen) guide.showModal();

  document.addEventListener("keydown", event => {
    if(event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
       event.isComposing || guide.open || !/^[a-z]$/i.test(event.key) ||
       event.target.closest("input,textarea,select,[contenteditable],dialog") ||
       event.target.closest("#retro-arcade-header")) return;
    arena.querySelector('[data-letter="' + event.key.toUpperCase() + '"]')?.click();
  });
}

function renderHangman(){
  const parts = [
    '<circle cx="93" cy="40" r="12"/>', '<path d="M93 52v37"/>',
    '<path d="M93 59L73 74"/>', '<path d="M93 59l20 15"/>',
    '<path d="M93 89l-18 28"/>', '<path d="M93 89l18 28"/>'
  ];
  const status = $("status");
  arena.innerHTML = `
    <div class="hm-sheet">
      <svg viewBox="0 0 135 140" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 130h119M26 130V10h67M26 40L56 10M12 130l14-20 14 20" stroke="#754524" stroke-width="7"/>
        <path d="M93 10v18" stroke="#9d6828" stroke-width="4"/>
        <g id="hm-figure" stroke="#3b2014" stroke-width="5"></g>
      </svg>
      <div class="hm-counts">
        <strong>Word ${round+1} of ${max}</strong>
        Incorrect <b id="hm-misses">0</b> / 6<br>
        Attempts left <b id="hm-left">6</b>
      </div>
    </div>
    <div class="hm-word" role="img"></div>`;
  const tiles = arena.querySelector(".hm-word");
  const grid = document.createElement("div");
  grid.className = "letters";
  grid.setAttribute("role","group");
  grid.setAttribute("aria-label","Choose a letter");
  arena.append(status,grid);
  function reveal(finished){
    const values = [...word].map(ch => finished || lettersUsed.has(ch) ? ch : "");
    tiles.replaceChildren(...values.map(value => {
      const tile = document.createElement("span");
      tile.textContent = value || "_";
      return tile;
    }));
    tiles.setAttribute("aria-live","polite");
    tiles.setAttribute("aria-label",values.map(value => value || "blank").join(", "));
  }
  reveal(false);

  function guess(letter,key){
    if(!grid.isConnected || $("hm-guide")?.open || lettersUsed.has(letter)) return;
    lettersUsed.add(letter);
    const correct = word.includes(letter);
    if(!correct){
      $("hm-figure").insertAdjacentHTML("beforeend",parts[wrong++]);
      $("hm-misses").textContent = wrong;
      $("hm-left").textContent = 6-wrong;
    }
    const focused = document.activeElement === key;
    key.disabled = true;
    key.className = correct ? "hit" : "miss";
    key.setAttribute("aria-label",letter + (correct ? ", correct" : ", incorrect"));
    const mark = document.createElement("small");
    mark.setAttribute("aria-hidden","true");
    mark.textContent = correct ? "✓" : "×";
    key.append(mark);
    const solved = [...word].every(ch => lettersUsed.has(ch));
    const finished = solved || wrong === 6;
    reveal(finished);
    if(!finished){
      say(letter + (correct ? " is correct!" :
        " is incorrect. " + (6-wrong) + " attempts left."));
      if(focused) {
        const keys = [...grid.children];
        const next = keys.slice(keys.indexOf(key)+1).find(b => !b.disabled) || grid.querySelector(":enabled");
        next.focus({preventScroll:true});
      }
      return;
    }

    add(Number(solved),(solved ? "Solved!" : "Out of guesses.") + " Word: " + word + ".");
    grid.remove();
    const result = document.createElement("div");
    result.className = "hm-result";
    result.textContent = round === max ? "Session complete · " + score + " of " + max + " solved" :
      solved ? "Well played! +1 point" : "Six misses · No point";
    arena.append(result);
    if(round === max){
      $("reset").focus();
      return;
    }
    const advance = button("Next word",() => {
      if(!advance.isConnected || $("hm-guide").open) return;
      nextWord();
      say("Choose a letter.");
      renderHangman();
      arena.querySelector(".letters button").focus();
    });
    advance.className = "primary";
    arena.append(advance);
    advance.focus();
  }

  for(const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ"){
    const key = button(letter,() => guess(letter,key));
    key.dataset.letter = letter;
    grid.append(key);
  }
}
function renderReaction(){arena.replaceChildren();const label=round>=max?"Finished":reactionPhase==="wait"?"WAIT…":reactionPhase==="ready"?"TAP NOW!":"Start attempt";const b=button(label,()=>{if(round>=max)return;if(reactionPhase==="idle"){reactionPhase="wait";renderReaction();say("Wait for green.");const token=epoch;reactionTimer=setTimeout(()=>{if(token!==epoch||reactionPhase!=="wait")return;reactionPhase="ready";renderReaction();reactionStart=performance.now();say("Tap now!")},1200+randomInt(2801))}else if(reactionPhase==="wait"){clearTimeout(reactionTimer);reactionPhase="idle";add(0,"Too early!");renderReaction()}else{const ms=Math.max(0,Math.round(performance.now()-reactionStart));reactionPhase="idle";add(Math.max(0,1000-ms),ms+" ms.");renderReaction()}},round>=max);b.className="reaction "+reactionPhase;arena.append(b)}
document.addEventListener("keydown",e=>{if(game!=="2048"||done)return;const dir={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"}[e.key];if(dir){e.preventDefault();moveTile(dir)}});
function reset(){if(game==='cornhole')resetToss();beginReward();epoch++;clearTimeout(reactionTimer);tiles=Array(16).fill(0);mineSet=new Set();revealed=new Set();flags=new Set();flagMode=false;words=[];reactionPhase="idle";if(game==="2048"){tileMoved=false;tileRunId=crypto.randomUUID();spawnTile();spawnTile()}if(game==="scramble"||game==="hangman"){words=shuffle(wordBank.slice()).slice(0,5);word=words[0];} round=0;score=0;done=false;landing=null;aim=0;power=50;board=Array(9).fill("");fourBoard=Array(42).fill("");resetDiceRound();used={};memoryCards=game==="memory"?shuffle([...symbols,...symbols]):[];flipped=[];matched=[];moves=0;if(game==="scramble"||game==="hangman")nextWord();if(game==="cards"){deck=shuffle(Array.from({length:52},(_,i)=>({rank:i%13+2,suit:["♠","♥","♦","♣"][Math.floor(i/13)]})));current=deck.pop()}hud();say((game==="ttt"||game==="four")?"Your turn.":"Ready to play.");({coin:renderCoin,cards:renderCards,rps:renderRps,ttt:renderBoard,cornhole:renderCornhole,dice:renderDice,memory:renderMemory,four:renderFour,simon:renderSimon,"2048":render2048,mines:renderMines,scramble:renderScramble,hangman:renderHangman,reaction:renderReaction})[game]()}
$("reset").addEventListener("click",()=>{if(game==="cornhole"){if(!cornAuthInitialized||cornLoading)return;if(cornRunOwner==="guest")try{localStorage.removeItem("retro-cornhole-guest-v2")}catch(_){}const wasGuest=cornRunOwner==="guest";reset();if(wasGuest){cornRunOwner="guest";cornGuestSave()}return}reset()});try{if(!globalThis.crypto?.getRandomValues)throw Error("Secure randomness unavailable.");reset();if(game==="hangman")setupHangman();initTileSave();if(game==="cornhole"){if(window.retroArcadeSupabaseClient)void cornLoadAccount();else setTimeout(()=>{if(!cornAuthInitialized&&!cornLoading){if(window.retroArcadeSupabaseClient)void cornLoadAccount();else{cornAuthInitialized=true;cornRunOwner="guest";xpMessage("Account connection unavailable. Playing as guest; reload to reconnect.");renderCornhole()}}},5000)}}catch(e){say("Game could not start: "+e.message);$("reset").disabled=true}
