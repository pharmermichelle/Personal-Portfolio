// Keep catalog IDs independent of the read-only account evidence below.
window.arcadeCatalog = games => {
  const entries = [];
  const add = (id, name, category, rarity, goal, glyph, extra = {}) =>
    entries.push({id, name, category, rarity, goal, glyph, ...extra});
  const explorer = 'Arcade Explorer';
  add('first-game','First Game',explorer,'Common','Finish a qualifying game.','▶');
  add('arcade-sampler','Arcade Sampler',explorer,'Common','Finish three different qualifying games.','✦');
  add('arcade-explorer','Arcade Explorer',explorer,'Rare','Finish ten different qualifying games.','✧');
  add('level-up','Level Up','Game Mastery','Rare','Reach player level 5 through account XP.','↟');
  add('acorn-complete','Oakward Bound','Game Mastery','Legendary','Master all ten Acorn Ascent branches while signed in.','♧',{official:true,title:'Keeper of the Oak'});
  add('cheese-ten-levels','Big Cheese','Game Mastery','Epic','Clear ten distinct Cut the Cheese levels while signed in.','◩',{official:true,title:'Duke of Dairy'});

  add('midnight-survivor','Midnight Survivor','Game Mastery','Epic','Survive 120 verified active seconds in one Survive 2026 run.','👑',{official:true});
  add('lemon-double-take','The Double Take','Game Mastery','Epic','Finish two verified 100% displays in Lemon Pound Cake.','🍋',{official:true});

  // Aspirational challenges are not inferred from visits, client scores or saves.
  const trials = {
    'claws-vs-paws':['Paw Patrol','Win a round without conceding a point.'],
    'cut-the-cheese':['Wedge Wizard','Clear a level on the first attempt.'],
    'grass-snake':['Bug Hunter','Eat ten bugs in one run.'],
    'neon-pong':['Perfect Match','Win without conceding a point.'],
    'brick-blitz':['Clean Sweep','Clear a board without losing a ball.'],
    'fallen-grid':['Grid Architect','Clear four lines in one placement.'],
    'revive-nature':['Green Thumb','Restore an entire habitat.'],
    'rink-putt':['Ice Ace','Sink a putt in one shot.'],
    'hockey-gear-rush':['Full Kit','Complete a level without missing a pickup.'],
    'survive-2026':['Survivor','Finish a survival round.'],
    'acorn-ascent':['Crown Climber','Master the final branch.'],
    'bugged-out':['Bug Buster','Clear a wave without a miss.'],
    'coastline-cruiser':['Seaside Scout','Pass ten obstacles in one drive.'],
    'lemon-pound-cake':['Golden Slice','Complete a recipe without a mistake.'],
    'wizards-mana':['Spellsmith','Complete a forge upgrade.'],
    'whack-a-bug':['Quick Swat','Hit five bugs in a row.'],
    'ferret-life':['Quiet Paws','Hide successfully during a human visit.'],
    'inbox-hero':['Inbox Zero','Finish a round with an empty inbox.'],
    'community-garden':['Bloom Keeper','Complete a harvest.'],
    'simon-says':['Echo Chamber','Repeat a sequence of eight signals.'],
    '2048':['Double Vision','Build a 2048 tile.'],
    minesweeper:['Safe Ground','Reveal every safe square.'],
    'word-scramble':['Wordsmith','Solve five scrambles in one round.'],
    hangman:['Ink Saver','Guess a word without a wrong letter.'],
    'reaction-time':['Lightning','React in under 300 milliseconds without a false start.'],
    'five-dice-challenge':['All Alike','Roll five matching dice.'],
    'memory-match':['Mirror Mage','Match every pair without a miss.'],
    'four-in-a-row':['Diagonal Star','Win with a diagonal line.'],
    'heads-or-tails':['Coin Caller','Predict three flips in a row.'],
    'higher-or-lower':['Card Reader','Make five correct calls in a row.'],
    'rock-paper-scissors':['Triple Threat','Win once with each gesture.'],
    'tic-tac-toe':['Corner Crown','Win along a diagonal.'],
    'backyard-cornhole':['Cornhole Champion','Win a match with a final throw through the hole.'],
    plinko:['Lucky Seven','Land in all seven zones across multiple rounds.']
  };
  for (const [name,id] of games) {
    const trial = trials[id];
    if (!trial) continue;
    add('debut-'+id,name+' • Debut',explorer,'Common','Finish your first verified session in '+name+'.','▶');
    add('return-'+id,name+' • Encore','Return Visits','Uncommon','Complete '+name+' sessions on two different days. No streak needed.','↻');
    add('best-'+id,name+' • Breakthrough','Personal Bests','Rare','Improve a verified '+name+' result over your previous best.','◆');
    add('trial-'+id,trial[0],'Game Challenges','Epic',name+' · '+trial[1],'⚑');
  }
  for (const [limit,name] of [[100,'On the Board'],[25,'Rising Star'],[10,'Top Ten Contender'],[3,'Podium Hero'],[1,'Arcade Royalty']])
    add('rank-'+limit,name,'Leaderboard Milestones','Legendary','Place in the top '+limit+' on a verified leaderboard.','♛');
  for (const [id,name,goal] of [
    ['winter','Frostlight','Finish a winter event challenge.'],['spring','Petal Parade','Finish a spring event challenge.'],
    ['summer','Sun Chaser','Finish a summer event challenge.'],['autumn','Amber Arcade','Finish an autumn event challenge.']
  ]) add(id,name,'Seasonal Events','Rare',goal,'✻');
  for (const [id,name,goal] of [
    ['pair','Double Feature','Collect both Oakward Bound and Big Cheese.'],
    ['hats','Hat Rack','Collect three different account hats.'],
    ['kit','Ready for the Rink','Complete a Hockey Gear Rush outfit.'],
    ['display','Curator','Collect six official badges.']
  ]) add(id,name,'Collection Completion','Epic',goal,'❖');
  for (const id of ['violet','jade','pearl','indigo'])
    add('secret-'+id,'Secret Discovery','Hidden','Legendary','A hidden challenge. Details stay sealed until discovery.','?');
  return entries;
};

// Project immutable account receipts into the catalog. No local preferences,
// score submissions or inventory writes. Timed receipts count only as
// participation. They cannot attest to the outcome or score of a game.
window.arcadeEvidence = (badges, inventory, ledger) => {
  const earned = new Map(), rules = new Map();
  const unique = (rows, field, date) => {
    const result = new Map();
    for (const row of rows) {
      const time = Date.parse(row[date]);
      if (row[field] && Number.isFinite(time) && time < (result.get(row[field]) ?? Infinity))
        result.set(row[field], time);
    }
    return result;
  };
  const official = unique(badges, 'badge_id', 'earned_at');
  const items = unique(inventory, 'cosmetic_id', 'awarded_at');
  const ordered = times => times.filter(Number.isFinite).sort((a,b)=>a-b);
  function goal(id, detail, times, target=1, title) {
    const dates = ordered(times);
    rules.set(id, {detail, count:Math.min(target,dates.length), target, title});
    if (dates.length >= target) earned.set(id, dates[target-1]);
  }
  const midnight='midnight-survivor';
  rules.set(midnight,{count:Number(official.has(midnight)),target:1,detail:'120 active seconds · Midnight Spark Crown'});
  if(official.has(midnight)) earned.set(midnight,official.get(midnight));
  const lemon = 'lemon-double-take';
  const lemonDays = ledger.filter(row => row.source_key==='cake_proof_daily_v1').length;
  rules.set(lemon,{count:official.has(lemon)?2:Math.min(1,lemonDays),target:2,detail:'Verified displays · Lemon Glaze Beret'});
  if (official.has(lemon)) earned.set(lemon,official.get(lemon));
  const pair = ['acorn-complete','cheese-ten-levels'].map(id=>official.get(id));
  goal('pair','Earn both mastery badges.',pair,2,'Double Agent');
  goal('kit','Own the Rush helmet, hoodie and pants.',[5,10,15].map(n=>items.get('gear-rush-l'+String(n).padStart(2,'0'))),3,'Rink Captain');
  goal('hats','Distinct hats in account inventory.',[...items].filter(([id])=>
    id==='hat-cheese-wedge'||window.RetroGearWearables?.get(id)?.kind==='hat').map(([,t])=>t),3,'Mad Hatter');
  goal('autumn','Earn the 2026 Thanksgiving Turkey Hat.',[items.get('event-thanksgiving-2026-hat')],1,'Harvest Hero');

  const games = new Map([
    ['acorn-ascent','Solve a new branch puzzle.'],
    ['simon-says','Clear round 11 for a daily round credit.'],
    ['heads-or-tails','Improve your daily best in a ten-flip run.'],
    ['backyard-cornhole','Earn a tournament placement bonus.']
  ]);
  // Only these games use the paired, server-timed daily session RPC.
  // Coin, Simon and Cornhole keep their stricter, game-specific rules.
  const daily=new Set(['higher-or-lower','rock-paper-scissors','tic-tac-toe',
    'five-dice-challenge','memory-match','four-in-a-row','2048','minesweeper',
    'word-scramble','hangman','reaction-time']);
  const levels=new Map([['cut-the-cheese',200],['hockey-gear-rush',15],
    ['rink-putt',10],['fallen-grid',30],['brick-blitz',12]]);
  for(const id of daily) games.set(id,'Finish a signed-in session that earns daily participation credit.');
  for(const id of levels.keys()) games.set(id,'Earn a first-clear credit for a new level while signed in.');
  games.set('neon-pong','Finish a signed-in match that earns match XP.');
  const credited=new Set();
  function participation(row){
    const {game_id:id,source_key:key,source_ref:ref,amount,time}=row;
    if(typeof ref!=='string')return false;
    let session;
    if(daily.has(id)){
      const date=new Date(time).toISOString().slice(0,10);
      if(key!=='classic_daily_play_v1'||amount!==2||ref!==id+':'+date)return false;
      session=ref;
    }else if(levels.has(id)){
      if(key!=='level-clear:'+id||!/^level-[0-9]{3}$/.test(ref))return false;
      const n=Number(ref.slice(6));
      if(n<1||n>levels.get(id))return false;
      session=id+':'+ref;
    }else if(id==='neon-pong'){
      if(!/^neon-pong:(score-3|score-5|victory|new-rally)$/.test(key)||
          amount!==(key==='neon-pong:victory'?3:1)||
          !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(ref))return false;
      session=id+':'+ref;
    }else return false;
    if(credited.has(session))return false;
    credited.add(session);
    return true;
  }
  const sessions = new Map([...games.keys()].map(id=>[id,new Map()]));
  const qualifies = {
    'acorn-ascent':(key,ref)=>key==='level-clear:acorn-ascent' && /^level-(0[1-9]|10)$/.test(ref),
    'simon-says':(key,ref)=>key==='simon_daily_round_v1' && /^simon-says:[0-9]{4}-[0-9]{2}-[0-9]{2}:(1[1-9]|[23][0-9]|40)$/.test(ref),
    'heads-or-tails':(key,ref)=>key==='coin_daily_best_v1' && /^heads-or-tails:[0-9]{4}-[0-9]{2}-[0-9]{2}:([1-9]|10)$/.test(ref),
    'backyard-cornhole':key=>/^cornhole_placement_v[12]$/.test(key)
  };
  const rows = new Map();
  for (const row of ledger) {
    const time = Date.parse(row.created_at);
    if (row.id && Number.isFinite(time) && Number.isInteger(row.amount) && row.amount>0)
      rows.set(row.id,{...row,time});
  }
  let xp=0, levelDate;
  const branches=new Map(), cheese=new Set();
  let highestBranch=0, branchRecord;
  const chronological=[...rows.values()].sort((a,b)=>a.time-b.time);
  const podiums=new Map(), closingRounds=new Set(), simonDays=new Set();
  let coinStreak, highestCoin=0, simonRecord, simonTwenty, previousBest=0, currentBest=0;
  for (const row of chronological) {
    const {game_id:id,source_key:key,source_ref:ref,time}=row;
    xp+=row.amount;
    if (xp>=800) levelDate ??= time; // Existing level 5 threshold
    const timed=participation(row);
    if (id==='cut-the-cheese' && timed) cheese.add(ref);
    // A placement and the final points share a transaction timestamp. Keep
    // full database precision and the run UUID when joining these receipts.
    if (id==='backyard-cornhole' && key==='cornhole_points_v2' &&
        [11,12].includes(row.amount) && /^[0-9a-f-]{36}:[1-9][0-9]*$/.test(ref))
      closingRounds.add(ref.split(':')[0]+'|'+row.created_at);
    if (!games.has(id) || !(timed || qualifies[id]?.(key,ref))) continue;
    if (id==='acorn-ascent') {
      if(branches.has(ref))continue;
      const n=Number(ref.slice(6));
      if(highestBranch && n>highestBranch && time>branches.get('level-'+String(highestBranch).padStart(2,'0')))
        branchRecord ??= time;
      highestBranch=Math.max(n,highestBranch);
      branches.set(ref,time);
    }
    const day=new Date(time).toISOString().slice(0,10);
    if (id==='backyard-cornhole' && key==='cornhole_placement_v2' &&
        /^[0-9a-f-]{36}$/.test(ref) && !podiums.has(ref)) podiums.set(ref,row);
    if (id==='heads-or-tails') {
      // Seven is the maximum hits in ten flips without three consecutive hits.
      highestCoin=Math.max(highestCoin,Number(ref.split(':')[2]));
      if (highestCoin>=8) coinStreak ??= time;
    }
    if (id==='simon-says' && row.amount===1) {
      const [,playDay,n]=ref.split(':'), round=Number(n);
      if (!simonDays.has(playDay)) previousBest=currentBest;
      simonDays.add(playDay);
      currentBest=Math.max(currentBest,round);
      if (previousBest && round>previousBest) simonRecord ??= time;
      if (round>=20) simonTwenty ??= time;
    }
    const days=sessions.get(id);
    if (!days.has(day)) days.set(day,time);
  }
  goal('level-up','Account XP',[levelDate],1,'Level Headed');
  Object.assign(rules.get('level-up'),{count:Math.min(800,xp),target:800});
  for (const [id,count,detail] of [['acorn-complete',branches.size,'Distinct branches · Summit Tee'],
    ['cheese-ten-levels',cheese.size,'Distinct levels · Wedge Hat']]) {
    rules.set(id,{count:Math.min(10,count),target:10,detail});
    if (official.has(id)) earned.set(id,official.get(id));
  }
  const first=[];
  for (const [id,detail] of games) {
    const times=[...sessions.get(id).values()];
    first.push(times[0]);
    goal('debut-'+id,detail,times);
    goal('return-'+id,detail+' Counted by UTC day.',times,2);
    if(!qualifies[id]){
      rules.get('debut-'+id).participation=true;
      rules.get('return-'+id).participation=true;
    }
  }
  const qualifying='Each distinct Debut crest counts once.';
  goal('first-game',qualifying,first,1,'Arcade Rookie');
  goal('arcade-sampler',qualifying,first,3,'Arcade Scout');
  goal('arcade-explorer',qualifying,first,10);
  goal('best-acorn-ascent','Solve a higher-numbered branch than your previous highest verified branch.',[branchRecord]);
  goal('trial-acorn-ascent','Solve branch 10.',[branches.get('level-10')],1,'Crown Climber');
  goal('trial-simon-says','Verified by a round 11+ sequence credit.',[earned.get('debut-simon-says')],1,'Echo Keeper');
  goal('best-heads-or-tails','Beat a previous score on the same UTC day.',[earned.get('debut-heads-or-tails')],1,'Coin Sage');
  goal('trial-heads-or-tails','Verified by a daily improvement to at least 8 correct out of 10.',[coinStreak],1,'Fortune Teller');
  if (!coinStreak) Object.assign(rules.get('trial-heads-or-tails'),{count:highestCoin,target:8});
  goal('best-simon-says','Beat your highest credited round from earlier UTC days (round 11+).',
    [simonRecord],1,'Memory Maestro');
  const placements=[...podiums.values()];
  // Full podium bonuses are 2, 6 and 10. Only improvements can pay 4 or 8.
  goal('best-backyard-cornhole','Improve a credited podium finish on the same UTC day.',
    placements.filter(r=>[4,8].includes(r.amount)).map(r=>r.time),1,'Podium Climber');
  const gold=placements.filter(r=>r.amount===10);
  // Four bags score 0, 1 or 3 each. Net 11+ requires all four in the hole.
  goal('trial-backyard-cornhole','Win a full 10-point placement bonus with 11+ net points on the final credited round.',
    gold.filter(r=>closingRounds.has(r.source_ref+'|'+r.created_at)).map(r=>r.time),1,'Bag Whisperer');

  // Keep discoveries sealed until their specific account evidence exists.
  function discover(id,name,glyph,detail,times,target,title) {
    goal(id,detail,times,target,title);
    if (earned.has(id)) rules.get(id).reveal={name,glyph,goal:detail};
  }
  discover('secret-violet','Five Branches','♧','Solve five distinct Acorn Ascent branches.',
    [...branches.values()],5,'Canopy Scout');
  discover('secret-jade','Perfect Recall','♫','Clear a 20-signal Simon sequence.',
    [simonTwenty],1,'Signal Sage');
  discover('secret-pearl','Five to Glory','★','Earn the Cornhole champion shirt with five tournament wins.',
    [items.get('cornhole-champion-shirt')],1,'Tournament Champion');
  discover('secret-indigo','Double Crown','♛','Win two full-bonus Cornhole tournaments for ten match wins.',
    gold.map(r=>r.time),2,'Double Crown');
  return {earned,rules};
};
