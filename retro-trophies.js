// Presentation only. Only existing server-issued badge IDs are eligible for a receipt.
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
