/* Original, shared Hockey Gear Rush cosmetics. Presentation only:
 * ownership and unlocks always come from Supabase inventory, never from this list. */
(function(root){
"use strict";
const ITEMS=[
  {
    "id": "gear-rush-l01",
    "level": 1,
    "title": "Rookie Rink Cap",
    "kind": "hat",
    "color": "#f24566"
  },
  {
    "id": "gear-rush-l02",
    "level": 2,
    "title": "Locker Room Tee",
    "kind": "shirt",
    "color": "#e83750"
  },
  {
    "id": "gear-rush-l03",
    "level": 3,
    "title": "Tape Stripe Shorts",
    "kind": "pants",
    "color": "#d93255"
  },
  {
    "id": "gear-rush-l04",
    "level": 4,
    "title": "Faceoff Star Frame",
    "kind": "frame",
    "color": "#efb65d"
  },
  {
    "id": "gear-rush-l05",
    "level": 5,
    "title": "Captain's Hockey Helmet",
    "kind": "hat",
    "color": "#e5e8ef"
  },
  {
    "id": "gear-rush-l06",
    "level": 6,
    "title": "Home Ice Jersey",
    "kind": "shirt",
    "color": "#dc2248"
  },
  {
    "id": "gear-rush-l07",
    "level": 7,
    "title": "Skater Warmup Pants",
    "kind": "pants",
    "color": "#9e183d"
  },
  {
    "id": "gear-rush-l08",
    "level": 8,
    "title": "Goal Light Frame",
    "kind": "frame",
    "color": "#ff7e95"
  },
  {
    "id": "gear-rush-l09",
    "level": 9,
    "title": "Away Game Beanie",
    "kind": "hat",
    "color": "#8db3ff"
  },
  {
    "id": "gear-rush-l10",
    "level": 10,
    "title": "Frozen Rink Hoodie",
    "kind": "shirt",
    "color": "#61cddc"
  },
  {
    "id": "gear-rush-l11",
    "level": 11,
    "title": "Power Play Joggers",
    "kind": "pants",
    "color": "#5276bb"
  },
  {
    "id": "gear-rush-l12",
    "level": 12,
    "title": "Overtime Spark Frame",
    "kind": "frame",
    "color": "#a883ff"
  },
  {
    "id": "gear-rush-l13",
    "level": 13,
    "title": "All-Star Visor",
    "kind": "hat",
    "color": "#ffe98f"
  },
  {
    "id": "gear-rush-l14",
    "level": 14,
    "title": "Championship Sweater",
    "kind": "shirt",
    "color": "#ffd86f"
  },
  {
    "id": "gear-rush-l15",
    "level": 15,
    "title": "Final Buzzer Pants",
    "kind": "pants",
    "color": "#ffb274"
  }
];

const milestoneLevels=new Set([5,10,15]);
for(const item of ITEMS){
 item.category="game";
 item.active=milestoneLevels.has(item.level);
}
const LEVEL_PALETTE=["#56d3da","#a989ed","#ffac6d","#ff89b6","#a4d97c","#82aff3","#e8c977"];
for(let level=2;level<=50;level++){
 ITEMS.push({
   id:"level-shirt-"+String(level).padStart(2,"0"),
   title:"Level "+level+" Arcade Shirt",level,kind:"shirt",
   category:"level",active:true,
   color:LEVEL_PALETTE[(level-2)%LEVEL_PALETTE.length]
 });
}
ITEMS.push({
 id:"event-thanksgiving-2026-frame",title:"Thanksgiving 2026 Frame",level:0,
 kind:"frame",category:"event",active:true,color:"#e6a04f"
},{
 id:"event-thanksgiving-2026-hat",title:"Thanksgiving Turkey Hat",level:0,
 kind:"hat",category:"event",active:true,color:"#c77f42"
});
ITEMS.push({id:"cornhole-25-holes-pants",title:"Bullseye Shorts",level:25,kind:"pants",category:"game",active:true,color:"#287e71",unlockText:"Land 25 lifetime Cornhole holes"},{id:"cornhole-champion-shirt",title:"Backyard Champion Tee",level:5,kind:"shirt",category:"game",active:true,color:"#c98529",unlockText:"Win the full Cornhole tournament"});
ITEMS.push({id:"midnight-spark-crown",title:"Midnight Spark Crown",kind:"hat",category:"game",
 active:true,color:"#182765",unlockText:"Midnight Survivor · Survive 120 verified active seconds in one run."});
ITEMS.push({id:"lemon-beret",title:"Lemon Glaze Beret",kind:"hat",category:"game",
 active:true,color:"#ffdb42",unlockText:"The Double Take · Finish two verified 100% displays in Lemon Pound Cake."});
const byId=new Map(ITEMS.map(item=>[item.id,item]));
const esc=v=>String(v).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
function artwork(id){
 const item=byId.get(id);if(!item)return "";
 const c=esc(item.color),dark="#2e1b3a",white="#fff9f2";
 if(id==="midnight-spark-crown"){
   return '<g stroke="#ffce58" stroke-width="4" stroke-linejoin="round">'
     +'<path fill="#182765" d="M46 44L37 9 68 26 90 4 112 26 143 9 134 44Q90 34 46 44Z"/>'
     +'<path fill="#fff8c4" stroke-width="1" d="M90 12L94 22 104 25 94 28 90 37 86 28 76 25 86 22Z M27 3L30 11 37 13 30 15 27 23 24 15 17 13 24 11Z M153 4L156 12 164 15 156 17 153 25 150 17 143 15 150 12Z"/>'
     +'<circle cx="57" cy="33" r="2"/><circle cx="123" cy="33" r="2"/></g>';
 }
 if(id==="lemon-beret"){
   return '<g stroke="#472e38" stroke-width="4" stroke-linejoin="round">'
    +'<path fill="#f5aa21" d="M44 31Q88 14 136 30L134 43Q94 37 48 46Z"/>'
    +'<path fill="#ffda38" d="M34 32C24 7 86 3 111 11Q143 15 147 36Q92 29 48 39Z"/>'
    +'<path fill="#60bb74" d="M91 12Q68 16 66 2Q82 0 91 12Q96 0 113 3Q110 16 91 12Z"/>'
    +'<path stroke="#fff9d6" stroke-width="6" fill="none" stroke-linecap="round" d="M51 27Q61 19 75 20M101 26Q117 20 133 29"/></g>';
 }
 if(item.id==="event-thanksgiving-2026-hat"){
   return '<g stroke="'+dark+'" stroke-width="4" stroke-linejoin="round">'
    +'<ellipse cx="90" cy="38" rx="53" ry="21" fill="#a96937"/>'
    +'<path d="M55 40Q34 3 60 1L76 20Q73 -9 92 0L101 22Q121 -9 133 4L120 29Q152 6 154 33L123 49Z" fill="#e2a343"/>'
    +'<circle cx="90" cy="24" r="22" fill="#bc713d"/>'
    +'<circle cx="82" cy="21" r="3" fill="'+dark+'"/><circle cx="99" cy="21" r="3" fill="'+dark+'"/>'
    +'<path d="M91 27l-9 7h18Z" fill="#f2c864"/>'
    +'</g>';
 }
 if(id==="cornhole-25-holes-pants")return '<g stroke="#2e1b3a" stroke-width="4" stroke-linejoin="round"><path d="M62 180H89V209H60Z M92 180H120L122 209H92Z" fill="#287e71"/><circle cx="76" cy="194" r="9" fill="#ffdd61"/><circle cx="76" cy="194" r="4" fill="#2e1b3a"/><text x="108" y="200" fill="white" stroke="none" font-size="13" font-weight="bold" text-anchor="middle">25</text></g>';
 if(id==="cornhole-champion-shirt")return '<g stroke="#2e1b3a" stroke-width="4" stroke-linejoin="round"><path d="M62 115L75 109H104L119 115L130 151L119 184H62L50 151Z" fill="#c98529"/><path d="M78 135H102V145Q102 157 90 158Q78 157 78 145Z" fill="#ffed8a"/><path d="M78 138H71V144Q71 150 80 150M102 138H109V144Q109 150 100 150M90 158V166M80 166H100" stroke="#ffed8a" fill="none"/><text x="90" y="178" font-size="10" text-anchor="middle" fill="white" stroke="none" font-weight="bold">CHAMPION</text></g>';
 switch(item.kind){
  case "hat":
   return '<g><path d="M39 36Q90 -12 141 36L138 47Q91 60 42 46Z" fill="'+c+'" stroke="'+dark+'" stroke-width="5"/><path d="M46 39Q90 26 135 39L152 49Q91 67 29 49Z" fill="'+c+'" stroke="'+dark+'" stroke-width="4"/><path d="M62 26Q89 15 118 26" stroke="'+white+'" fill="none" stroke-width="5"/><text x="90" y="39" font-size="15" text-anchor="middle" fill="'+dark+'" font-weight="900">'+item.level+'</text></g>';
  case "shirt":
   return '<g><path d="M62 115L75 109H104L119 115L130 151L119 184H62L50 151Z" fill="'+c+'" stroke="'+dark+'" stroke-width="5"/><path d="M64 120h52M72 137h37M72 160h37" stroke="'+white+'" stroke-width="5" opacity=".78"/><path d="M77 109Q90 125 103 109" stroke="'+dark+'" stroke-width="4" fill="none"/><text x="90" y="157" font-size="20" text-anchor="middle" fill="'+dark+'" font-weight="900">'+item.level+'</text></g>';
  case "pants":
   return '<g><path d="M62 180L89 180L89 209L60 209Z M92 180L120 180L122 209L92 209Z" fill="'+c+'" stroke="'+dark+'" stroke-width="4"/><path d="M70 186h13M99 186h13" stroke="'+white+'" stroke-width="4"/><path d="M76 189v17M106 189v17" stroke="'+dark+'" stroke-width="3"/></g>';
  case "frame":
   return '<g fill="none" stroke="'+c+'" stroke-width="6" stroke-linecap="round"><path d="M14 63V17H59M121 17h45v46M14 173v46h45M121 219h45v-46"/><circle cx="28" cy="28" r="5" fill="'+white+'"/><circle cx="152" cy="28" r="5" fill="'+white+'"/><circle cx="28" cy="205" r="5" fill="'+white+'"/><circle cx="152" cy="205" r="5" fill="'+white+'"/></g>';
 }
 return "";
}
function inject(svg,ids){
 if(typeof svg!=="string"||!svg.includes("</svg>"))return svg;
 const layers=["pants","shirt","hat","frame"].map(kind=>ids?.[kind]).filter(Boolean).map(artwork).join("");
 return svg.replace("</svg>",layers+"</svg>");
}
root.RetroGearWearables=Object.freeze({
 items:Object.freeze(ITEMS.map(item=>Object.freeze(item))),get:id=>byId.get(id)||null,artwork,inject
});
})(window);
