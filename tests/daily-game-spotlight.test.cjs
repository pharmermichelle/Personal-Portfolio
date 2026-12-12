const test=require("node:test"),assert=require("node:assert/strict");
const {pick,rotation}=require("../retro-daily-spotlight.js");
const games=rotation.map(id=>({id,platform:["desktop","mobile"]}));
const epoch=Date.UTC(2026,11,9),day=86400000;
test("one global UTC pick throughout the day and rotation at midnight",()=>{
 assert.equal(pick(games,epoch).game.id,rotation[0]);
 assert.equal(pick(games,epoch+day-1).game.id,rotation[0]);
 assert.equal(pick(games,epoch+day).game.id,rotation[1]);
 assert.equal(pick(games,epoch).date,"2026-12-09");
 assert.equal(pick(games,epoch).nextAt,epoch+day);
});
test("rotation covers all curated games before repeating",()=>{
 assert.equal(new Set(rotation.map((_,i)=>pick(games,epoch+i*day).game.id)).size,rotation.length);
 assert.equal(pick(games,epoch+rotation.length*day).game.id,rotation[0]);
 assert.equal(pick(games,epoch-day).game.id,rotation.at(-1));
});
test("catalog reordering does not change daily selection",()=>{
 assert.equal(pick(games.slice().reverse(),epoch).game.id,pick(games,epoch).game.id);
});
test("removed or desktop-only games are skipped; invalid input is safe",()=>{
 const eligible=games.slice(1);
 assert.equal(pick([{id:rotation[0],platform:["desktop"]},...eligible],epoch).game.id,rotation[1]);
 assert.equal(pick([],epoch),null);assert.equal(pick(games,NaN),null);
});
