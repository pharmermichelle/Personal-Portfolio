const assert=require('node:assert/strict');
const M=require('../projects/clearledger/app/progress.js');
const accounts=[
{id:'checking',kind:'checking',opening:100000,openDate:'2026-01-01'},
{id:'savings',kind:'savings',opening:50000,openDate:'2026-02-01'},
{id:'student',kind:'loan',opening:60000,openDate:'2026-01-01',minimum:10000,payDay:7,apr:0},
{id:'promo',kind:'credit',opening:30000,openDate:'2026-01-01',minimum:5000,payDay:24,apr:12,promo:'2027-01-01'}
];
const t=(date,account,type,amount,to='',category='Other')=>({date,account,type,amount,to,category});
const transactions=[t('2026-09-01','checking','income',20000),t('2026-09-07','checking','transfer',10000,'student','Debt payment'),t('2026-10-01','checking','income',20000),t('2026-11-01','checking','income',20000),t('2026-11-05','checking','transfer',5000,'savings'),t('2026-12-10','checking','income',99999)];
const data={accounts,transactions,bills:[]};
const h=M.history(data,'2026-12-18');assert.equal(h.values.checking,244999);assert.equal(h.values.savings,55000);assert.equal(h.values.student,50000);assert.equal(h.points[0].values.savings,null);
const cfg=M.defaults(data,h);assert.equal(cfg.flows.checking,18333);assert.equal(cfg.flows.savings,1667);assert.equal(cfg.sources.student,'checking');assert.equal(cfg.payments.student,10000);
const before=JSON.stringify(data);
const r=M.project(data,h,cfg,12);
assert.equal(r.payoff.student,'2027-05-07');assert.equal(JSON.stringify(data),before);
const faster=M.project(data,h,{...cfg,payments:{...cfg.payments,student:25000}},12);
assert.equal(faster.payoff.student,'2027-02-07');
assert.ok(faster.points[2].values.checking<r.points[2].values.checking);
assert.equal(faster.points[3].values.student,0);
assert.equal(M.total(h.points.at(-1),accounts,'cash'),299999);
assert.equal(M.total(h.points.at(-1),accounts,'net'),219999);
const noPayment=M.project(data,h,{...cfg,payments:{...cfg.payments,student:0}},12);assert.equal(noPayment.payoff.student,null);
const noIncome=M.project(data,h,{...cfg,payments:{student:50000,promo:30000},flows:{checking:-100000,savings:0}},12);assert.ok(noIncome.firstShortfall);
const hasRate=M.project(data,h,{...cfg,rates:{...cfg.rates,student:20}},12);assert.ok(hasRate.payoff.student>r.payoff.student);
assert.ok(r.points.some(p=>p.date==='2027-02-28'));
const monthEndData={accounts:[{id:'cash',kind:'cash',opening:10000,openDate:'2026-01-01'},{id:'card',kind:'credit',opening:2000,openDate:'2026-01-01',minimum:1000,payDay:31,apr:0}],transactions:[],bills:[]};
const monthEndHistory=M.history(monthEndData,'2027-01-30');
const monthEndProjection=M.project(monthEndData,monthEndHistory,M.defaults(monthEndData,monthEndHistory),12);
assert.equal(monthEndProjection.payoff.card,'2027-02-28');
console.log('Progress model tests passed: historical balance, transfer handling, cash/net, trend, exact payoff days, payment changes, APR, shortfall, no mutation.');
