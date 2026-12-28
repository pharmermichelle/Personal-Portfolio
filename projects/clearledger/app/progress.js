/* ClearLedger progress: local, dependency-free historical balances and what-if projections. */
'use strict';
const ProgressModel = (() => {
  const toDate = d => new Date(d+'T00:00:00Z');
  const iso = d => d.toISOString().slice(0,10);
  const addMonths = (m,n) => iso(new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7)-1+n,1))).slice(0,7);
  const monthEnd = m => iso(new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)));
  const due = (m,d) => m+'-'+String(Math.min(Math.max(1,d||1),+monthEnd(m).slice(-2))).padStart(2,'0');
  const debt = a => ['credit','loan'].includes(a.kind);
  const days = (a,b) => Math.max(0,(toDate(b)-toDate(a))/86400000);
  function change(t,a) {
    if(t.type==='transfer'){
      if(t.account===a.id)return debt(a)?t.amount:-t.amount;
      if(t.to===a.id)return debt(a)?-t.amount:t.amount;
      return 0;
    }
    if(t.account!==a.id)return 0;
    if(['income','refund'].includes(t.type))return debt(a)?-t.amount:t.amount;
    if(['expense','interest'].includes(t.type))return debt(a)?t.amount:-t.amount;
    return t.type==='adjust_up'?t.amount:t.type==='adjust_down'?-t.amount:0;
  }
  function history(data,now) {
    const tx=data.transactions.slice().sort((a,b)=>a.date.localeCompare(b.date));
    const accounts=data.accounts;
    const end=[now,...accounts.map(a=>a.openDate),tx.at(-1)?.date||now].sort().at(-1);
    const start=accounts.map(a=>a.openDate).sort()[0]||end;
    const points=[];
    const values=Object.fromEntries(accounts.map(a=>[a.id,a.opening]));
    let ti=0;
    const capture=date=>{
      while(ti<tx.length&&tx[ti].date<=date){for(const a of accounts)values[a.id]+=change(tx[ti],a);ti++;}
      points.push({date,values:Object.fromEntries(accounts.map(a=>[a.id,a.openDate<=date?values[a.id]:null]))});
    };
    for(let m=start.slice(0,7);monthEnd(m)<end;m=addMonths(m,1))capture(monthEnd(m));
    capture(end);
    return {points,end,values:{...values}};
  }
  function defaults(data,h) {
    const accounts=data.accounts, map=new Map(accounts.map(a=>[a.id,a]));
    const cash=accounts.filter(a=>!debt(a)), loans=accounts.filter(debt);
    const fullMonths=[1,2,3].map(n=>addMonths(h.end.slice(0,7),-n));
    const debtPayment=t=>t.type==='transfer'&&(debt(map.get(t.account)||{})||debt(map.get(t.to)||{}));
    const included=t=>!debtPayment(t)&&(['income','expense','refund','transfer'].includes(t.type))&&t.category!=='Debt payment';
    const flows={};
    for(const a of cash){
      const months=fullMonths.filter(m=>a.openDate<=m+'-01');
      const sum=data.transactions.filter(t=>months.includes(t.date.slice(0,7))&&included(t)).reduce((s,t)=>s+change(t,a),0);
      flows[a.id]=months.length?Math.round(sum/months.length):0;
    }
    const payments={},rates={},sources={};
    for(const a of loans){
      payments[a.id]=Math.max(0,a.minimum||0);
      rates[a.id]=a.promo&&a.apr===0?null:a.apr??null;
      const recent=data.transactions.filter(t=>t.type==='transfer'&&t.to===a.id&&cash.some(c=>c.id===t.account)).sort((x,y)=>y.date.localeCompare(x.date))[0];
      const bill=data.bills.find(b=>b.amount===a.minimum&&b.day===(a.payDay||1)&&cash.some(c=>c.id===b.account));
      sources[a.id]=bill?.account||recent?.account||cash.slice().sort((x,y)=>h.values[y.id]-h.values[x.id])[0]?.id||'';
    }
    return {flows,payments,rates,sources,fullMonths};
  }
  function project(data,h,config,horizon) {
    const accounts=data.accounts, cash=accounts.filter(a=>!debt(a)), loans=accounts.filter(debt);
    const v={...h.values}, last=Object.fromEntries(loans.map(a=>[a.id,h.end])), accrual=Object.fromEntries(loans.map(a=>[a.id,0]));
    const payoff=Object.fromEntries(loans.map(a=>[a.id,v[a.id]<=0?h.end:null]));
    const points=[{date:h.end,values:{...v}}];
    let firstShortfall=null;
    const interestTo=(a,date)=>{
      if(v[a.id]>0){
        const activeFrom=a.promo&&a.promo>last[a.id]?a.promo:last[a.id];
        accrual[a.id]+=v[a.id]*(config.rates[a.id]??0)*days(activeFrom,date)/36500;
      }
      last[a.id]=date;
    };
    const snapshot=()=>Object.fromEntries(accounts.map(a=>[a.id,Math.round(v[a.id]+(accrual[a.id]||0))]));
    const checkShortfall=date=>{
      if(!firstShortfall&&cash.some(a=>v[a.id]<0))firstShortfall=date;
    };
    // Exact scheduled payment dates; chart samples monthly. Continue debt-only simulation
    // beyond visible horizon to estimate payoff dates, with a 50-year cap.
    for(let i=0;i<=600;i++){
      const m=addMonths(h.end.slice(0,7),i), end=monthEnd(m);
      if(end<=h.end)continue;
      const visible=i<=horizon;
      const events=loans.filter(a=>v[a.id]>0).map(a=>({a,date:due(m,a.payDay)})).filter(e=>e.date>h.end).sort((a,b)=>a.date.localeCompare(b.date));
      for(const {a,date} of events){
        interestTo(a,date);
        const owed=Math.max(0,Math.round(v[a.id]+accrual[a.id]));
        const pay=Math.min(owed,Math.max(0,config.payments[a.id]||0));
        if(pay>0){
          const interestPaid=Math.min(pay,accrual[a.id]);
          accrual[a.id]-=interestPaid;
          v[a.id]-=pay-interestPaid;
          if(pay>=owed){v[a.id]=0;accrual[a.id]=0;payoff[a.id]??=date;}
          if(visible&&cash.some(c=>c.id===config.sources[a.id]))v[config.sources[a.id]]-=pay;
        }
        if(visible)checkShortfall(date);
      }
      for(const a of loans)interestTo(a,end);
      if(visible){
        // Recorded monthly non-debt net flow is an aggregate, not a dated bill forecast.
        // Prorate only the remaining part of the current month.
        const portion=i===0?days(h.end,end)/+end.slice(-2):1;
        for(const a of cash)v[a.id]+=Math.round((config.flows[a.id]||0)*portion);
        checkShortfall(end);
        points.push({date:end,values:snapshot()});
      }
      if(i>=horizon&&loans.every(a=>payoff[a.id]||!(config.payments[a.id]>0)))break;
    }
    return {points,payoff,firstShortfall};
  }
  const total=(p,accounts,mode)=>accounts.reduce((s,a)=>p.values[a.id]==null?s:s+(debt(a)?(mode==='cash'?0:-p.values[a.id]):p.values[a.id]),0);
  return {history,defaults,project,total,debt,change,monthEnd,addMonths};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ProgressModel;

function renderProgress(){
  const target=document.querySelector('#page-progress');
  if(!target)return;
  if(!state.accounts.length){target.innerHTML='<h1>Progress</h1><p>Add an account to view balance history and forecasts.</p>';return;}
  const model=ProgressModel, h=model.history(state,today()), defaults=model.defaults(state,h), p=state.settings.progressProjection||{};
  const accounts=state.accounts, cash=accounts.filter(a=>!model.debt(a)), loans=accounts.filter(model.debt);
  const cap=(value,fallback,max=1e10)=>Number.isSafeInteger(value)&&Math.abs(value)<=max?value:fallback;
  const cfg={flows:{},payments:{},rates:{},sources:{}};
  for(const a of cash)cfg.flows[a.id]=cap(p.flows?.[a.id],defaults.flows[a.id]);
  for(const a of loans){
    cfg.payments[a.id]=Math.max(0,cap(p.payments?.[a.id],defaults.payments[a.id]));
    cfg.rates[a.id]=p.rates?.[a.id]===null?null:Number.isFinite(p.rates?.[a.id])&&p.rates[a.id]>=0&&p.rates[a.id]<=1000?p.rates[a.id]:defaults.rates[a.id];
    cfg.sources[a.id]=cash.some(c=>c.id===p.sources?.[a.id])?p.sources[a.id]:defaults.sources[a.id];
  }
  let horizon=[12,24,36,60].includes(p.horizon)?p.horizon:36;
  let past=[6,12,24,0].includes(p.past)?p.past:12;
  const fmtDate=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'—';
  const labelMonth=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',year:'2-digit',timeZone:'UTC'});
  const dollars=n=>(n/100).toFixed(2);
  const field=(id,label,val,allowNegative=false)=>'<label>'+esc(label)+'<input id="'+id+'" type="number" inputmode="decimal" '+(allowNegative?'':'min="0" ')+'step="0.01" value="'+esc(val)+'"></label>';
  const chart=(id,title,subtitle,controls='')=>`<section class="panel progress-card"><h2>${esc(title)}</h2><p class="hint">${esc(subtitle)}</p>${controls}<div id="progress-stats-${id}" class="progress-stats"></div><canvas id="progress-chart-${id}" class="progress-chart" role="img" aria-label="${esc(title)} balance history and projection"></canvas><details class="progress-values"><summary>Chart values</summary><div id="progress-values-${id}" class="table-wrap"></div></details></section>`;
  const cashControls=(a,i)=>field('progress-flow-'+i,'Monthly net cash change before debt payments ($)',dollars(cfg.flows[a.id]),true)+`<p class="hint">Recorded trend: ${money(defaults.flows[a.id])}/month.</p>`;
  const debtControls=(a,i)=>`<div class="form-grid">${field('progress-pay-'+i,'Monthly payment ($)',dollars(cfg.payments[a.id]))}${field('progress-rate-'+i,a.promo?'APR after promotion (%)':'Annual interest rate (%)',cfg.rates[a.id]??'')}<label>Pay from<select id="progress-source-${i}">${cash.map(c=>opt(c.id,c.name,cfg.sources[a.id])).join('')||'<option value="">No cash account</option>'}</select></label></div>${a.promo?`<p class="hint">0% modeled until ${esc(a.promo)}.</p>`:''}<p class="hint" id="progress-rate-note-${i}"></p>`;
  target.innerHTML=`<h1>Progress</h1><p class="sub">See your real balances and explore what happens next.</p><section class="panel progress-settings"><div class="form-grid"><label>Show history<select id="progress-past">${[6,12,24,0].map(n=>opt(String(n),n?n+' months':'All history',String(past))).join('')}</select></label><label>Forecast length<select id="progress-horizon">${[12,24,36,60].map(n=>opt(String(n),n+' months',String(horizon))).join('')}</select></label></div><div class="progress-legend"><span><i></i> Recorded</span><span><i class="projected"></i> Estimated</span></div><p class="hint">Forecasts are what-if estimates, not bank records. Cash trends use up to three completed calendar months of entered activity; older records may omit accounts or activity. The editable forecast excludes previous debt payments, loan proceeds and balance adjustments. Scheduled debt payments are modeled on their due days; other cash flows are added at month end. No new debt charges, fees, or automatic rollover of freed payments are assumed.</p><button id="progress-reset" type="button">Reset forecast assumptions</button></section><div id="progress-warning" role="status" class="callout"></div><div class="progress-grid">${chart('cash','Cash on hand','Combined checking, savings and cash accounts.')}${chart('net','Net balance','Recorded cash minus amounts owed.')}</div><h2 class="progress-heading">Accounts</h2><div class="progress-grid">${cash.map((a,i)=>chart('a'+accounts.indexOf(a),a.name,'Cash account · edit the monthly trend below.',cashControls(a,i))).join('')}${loans.map((a,i)=>chart('a'+accounts.indexOf(a),a.name,'Debt balance · customize amount, rate and payment source.',debtControls(a,i))).join('')}</div>`;
  const get=id=>document.getElementById(id);
  let currentCharts=[];
  function save(){
    update(s=>{s.settings.progressProjection={horizon,past,flows:{...cfg.flows},payments:{...cfg.payments},rates:{...cfg.rates},sources:{...cfg.sources}}});
  }
  function renderChart(id,title,actual,projected,payoff){
    const end=projected.at(-1)?.value??actual.at(-1)?.value??0;
    const start=actual.at(-1)?.value??0;
    const stats=get('progress-stats-'+id);
    stats.innerHTML=`<div><span>Recorded now</span><strong>${money(start)}</strong></div><div><span>Estimated ${esc(labelMonth(projected.at(-1)?.date||h.end))}</span><strong>${money(end)}</strong></div>${payoff!==undefined?`<div><span>Estimated payoff</span><strong>${payoff?(payoff<=h.end?'Already paid':esc(fmtDate(payoff))):'Not within 50 years'}</strong></div>`:''}`;
    const table=get('progress-values-'+id);
    table.innerHTML='<table><thead><tr><th>Date</th><th>Type</th><th class="num">Balance</th></tr></thead><tbody>'+actual.filter(x=>x.value!=null).map(x=>`<tr><td>${esc(fmtDate(x.date))}</td><td>Recorded</td><td class="num">${money(x.value)}</td></tr>`).join('')+projected.slice(1).map(x=>`<tr><td>${esc(fmtDate(x.date))}</td><td>Estimated</td><td class="num">${money(x.value)}</td></tr>`).join('')+'</tbody></table>';
    const canvas=get('progress-chart-'+id);canvas.setAttribute('aria-label',title+', recorded '+money(start)+', projected '+money(end)+(payoff!==undefined?', payoff '+(payoff||'not projected'):''));
    currentCharts.push({canvas,actual,projected});
    drawProgressChart(canvas,actual,projected);
  }
  function refresh(){
    const result=model.project(state,h,cfg,horizon);
    const hist=past?h.points.filter(x=>x.date>=model.addMonths(h.end.slice(0,7),-past)+'-01'):h.points;
    const toSeries=(points,fn)=>points.map(x=>({date:x.date,value:fn(x)}));
    currentCharts=[];
    renderChart('cash','Cash on hand',toSeries(hist,x=>model.total(x,accounts,'cash')),toSeries(result.points,x=>model.total(x,accounts,'cash')));
    renderChart('net','Net balance',toSeries(hist,x=>model.total(x,accounts,'net')),toSeries(result.points,x=>model.total(x,accounts,'net')));
    for(const [i,a] of accounts.entries()){
      renderChart('a'+i,a.name,toSeries(hist,x=>x.values[a.id]),toSeries(result.points,x=>x.values[a.id]),model.debt(a)?result.payoff[a.id]:undefined);
    }
    const unknown=loans.filter(a=>h.values[a.id]>0&&cfg.rates[a.id]==null);
    get('progress-warning').textContent=[result.firstShortfall?'Projected account shortfall starts '+fmtDate(result.firstShortfall)+'. Negative cash is a funding warning, not available credit.':'No negative cash-account balance in the selected projection.',unknown.length?'Unknown APR assumed 0%: '+unknown.map(a=>a.name).join(', ')+'. Enter rates to improve estimates.':'',!cash.length?'No cash account available to fund payments.':''].filter(Boolean).join(' ');
    loans.forEach((a,i)=>{get('progress-rate-note-'+i).textContent=cfg.rates[a.id]==null?'APR unknown; using 0% as an illustrative assumption.':cfg.payments[a.id]<(a.minimum||0)&&h.values[a.id]>0?'Below recorded minimum; hypothetical only.':'Monthly payments stop after projected payoff.';});
  }
  function inputMoney(el,fn,allowNegative=false){el.addEventListener('input',()=>{if(el.value.trim()==='')return;const value=Number(el.value);if(!Number.isFinite(value)||(!allowNegative&&value<0)||Math.abs(value)>1e8)return;fn(Math.round(value*100));refresh();});el.addEventListener('change',save);}
  cash.forEach((a,i)=>inputMoney(get('progress-flow-'+i),x=>cfg.flows[a.id]=x,true));
  loans.forEach((a,i)=>{
    inputMoney(get('progress-pay-'+i),x=>cfg.payments[a.id]=x);
    const rate=get('progress-rate-'+i);rate.addEventListener('input',()=>{const n=rate.value===''?null:Number(rate.value);if(n===null||Number.isFinite(n)&&n>=0&&n<=1000){cfg.rates[a.id]=n;refresh();}});rate.addEventListener('change',save);
    get('progress-source-'+i).addEventListener('change',e=>{cfg.sources[a.id]=e.target.value;refresh();save();});
  });
  get('progress-horizon').addEventListener('change',e=>{horizon=Number(e.target.value);refresh();save();});
  get('progress-past').addEventListener('change',e=>{past=Number(e.target.value);refresh();save();});
  get('progress-reset').addEventListener('click',()=>{Object.assign(cfg,{flows:{...defaults.flows},payments:{...defaults.payments},rates:{...defaults.rates},sources:{...defaults.sources}});save();renderProgress();});
  refresh();
  // Redraw if the viewport changes; replace the previous listener when navigating back.
  if(window.progressResize)window.removeEventListener('resize',window.progressResize);
  window.progressResize=()=>{if(!target.hidden)for(const item of currentCharts)drawProgressChart(item.canvas,item.actual,item.projected);};
  window.addEventListener('resize',window.progressResize);
}
function drawProgressChart(canvas,actual,projected){
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const w=Math.max(240,canvas.clientWidth),height=canvas.clientHeight||230,dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(height*dpr);ctx.scale(dpr,dpr);
  const valid=[...actual,...projected].filter(p=>p.value!=null);
  if(!valid.length)return;
  const ts=d=>Date.parse(d+'T00:00:00Z');
  const first=ts(valid[0].date),last=ts(valid.at(-1).date);
  let lo=Math.min(0,...valid.map(p=>p.value)),hi=Math.max(0,...valid.map(p=>p.value));
  if(lo===hi)hi=lo+100;
  const left=65,right=w-12,top=15,bottom=height-30;
  const x=d=>left+(ts(d)-first)/Math.max(1,last-first)*(right-left);
  const y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
  const compact=v=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1}).format(v/100);
  ctx.font='13px system-ui, sans-serif';ctx.textBaseline='middle';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,q=y(v);ctx.strokeStyle='#dce6e8';ctx.beginPath();ctx.moveTo(left,q);ctx.lineTo(right,q);ctx.stroke();ctx.fillStyle='#43575c';ctx.textAlign='right';ctx.fillText(compact(v),left-7,q);}
  const split=x(projected[0]?.date||actual.at(-1).date);
  ctx.fillStyle='rgba(34,113,120,0.045)';ctx.fillRect(split,top,right-split,bottom-top);
  ctx.strokeStyle='#a3b5b8';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(split,top);ctx.lineTo(split,bottom);ctx.stroke();
  function line(points,dashed){
    ctx.beginPath();ctx.strokeStyle=dashed?'#4e8990':'#125863';ctx.lineWidth=dashed?2.2:3;ctx.setLineDash(dashed?[7,5]:[]);
    let started=false;
    for(const p of points){if(p.value==null){started=false;continue;}const px=x(p.date),py=y(p.value);if(!started){ctx.moveTo(px,py);started=true;}else ctx.lineTo(px,py);}
    ctx.stroke();
    const end=points.filter(p=>p.value!=null).at(-1);if(end){ctx.setLineDash([]);ctx.fillStyle=dashed?'#4e8990':'#125863';ctx.beginPath();ctx.arc(x(end.date),y(end.value),3.5,0,Math.PI*2);ctx.fill();}
  }
  line(actual,false);line(projected,true);
  ctx.setLineDash([]);ctx.fillStyle='#43575c';ctx.textBaseline='top';
  const labels=[{x:left,date:valid[0].date,align:'left'},{x:split,date:projected[0]?.date||valid.at(-1).date,align:'center'},{x:right,date:valid.at(-1).date,align:'right'}];
  const fmt=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',year:'2-digit',timeZone:'UTC'});
  const shown=[];
  labels.forEach((l,i)=>{if(i===1&&(split-left<85||right-split<85))return;ctx.textAlign=l.align;ctx.fillText(fmt(l.date),l.x,bottom+9);shown.push(l.x);});
  // Fill wide time spans with extra dates without colliding with boundary labels.
  ctx.textAlign='center';
  for(const fraction of [.5,.25,.75]){const px=left+fraction*(right-left);if(shown.some(q=>Math.abs(q-px)<85))continue;const d=new Date(first+fraction*(last-first)).toISOString().slice(0,10);ctx.fillText(fmt(d),px,bottom+9);shown.push(px);}
}
