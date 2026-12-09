const test=require("node:test"),assert=require("node:assert/strict");
const {createLibrary,key}=require("../retro-personal-library.js");
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test("favorites persist, toggle, and reject unknown games",()=>{
 const s=memory(),l=createLibrary(["a","b"],s);
 l.toggle("a");l.toggle("unknown");assert.deepEqual(l.snapshot().favorites,["a"]);
 const restored=createLibrary(["a","b"],s);restored.toggle("a");assert.deepEqual(restored.snapshot().favorites,[]);
});
test("recent games are unique, newest first, limited to twelve, and clear independently",()=>{
 const s=memory(),ids=Array.from({length:15},(_,i)=>"g"+i),l=createLibrary(ids,s);l.toggle("g0");
 ids.forEach(id=>l.opened(id));l.opened("g4");assert.equal(l.snapshot().recent.length,12);assert.equal(l.snapshot().recent[0],"g4");
 assert.equal(new Set(l.snapshot().recent).size,12);l.clearRecent();assert.deepEqual(l.snapshot().recent,[]);assert.deepEqual(l.snapshot().favorites,["g0"]);
});
test("old catalog entries and malformed stored values are discarded",()=>{
 const s=memory();s.setItem(key,JSON.stringify({favorites:["a","a","removed"],recent:["b",null,"removed"]}));
 const l=createLibrary(["a","b"],s);assert.deepEqual(l.snapshot().favorites,["a"]);assert.deepEqual(l.snapshot().recent,["b"]);
 s.setItem(key,"invalid");assert.equal(createLibrary(["a"],s).snapshot().persistent,false);
});
test("blocked storage retains in-memory preferences without interrupting browsing",()=>{
 const l=createLibrary(["a"],{getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}});
 l.toggle("a");l.opened("a");assert.deepEqual(l.snapshot(),{favorites:["a"],recent:["a"],persistent:false});
});

test("hub view updates and focus restoration use collection selectors",()=>{
 const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../retro-game-hub.html"),"utf8");
 assert.equal(html.split('$$("[data-library-view]").forEach').length-1,2);
 assert.ok(html.includes('$$("[data-favorite-id]").find'));
});
