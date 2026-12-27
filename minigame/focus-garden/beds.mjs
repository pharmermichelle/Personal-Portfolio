export const beds = [
  {name:'First light', layout:'#####/#...#/#SWB#/#...#/#####'},
  {name:'Daisy bend', layout:'#####/#S.W#/#.#.#/#..B#/#####', original:'#####/#S.W#/#.#.#/#B..#/#####'},
  {name:'Pebble pass', layout:'##.##/#.W.#/S.#.B/#...#/##.##'},
  {name:'Honeycomb', layout:'...S./.#.../WB#../..###/#..#.'},
  {name:'Winding walk', layout:'W..../.S.../#B.#./#..##/.##..'},
  {name:'Twin shoots', layout:'#.B../#.B.#/.W##./..W../...S#', original:'#.B../#.#.#/.WB#./..W../...S#'},
  {name:'Pollinators', layout:'...#./B..##/.#WS./W..#./.B#..'},
  {name:'Rose arch', layout:'..#.#/.#.B#/..W../..SW./#.B#.'},
  {name:'Tea for two', layout:'S...#/....W/...../#B.WB/#.###'},
  {name:'Full basket', layout:'....#/BB.../W.#.#/#.W.#/S.#..'},
  {name:'Acorn alley', layout:'....#/..#../.BS../....#/.AW##'},
  {name:'Rolling hills', layout:'..#../#.W../S.A../#B.../.#.#.'},
  {name:'Copper grove', layout:'....S/..AB./##.BW/...W#/#....'},
  {name:'Foxglove', layout:'...W#/..SA./..W../.#..#/#..BB'},
  {name:'A little push', layout:'#.AW./B..../..#../..WB./#..S#'},
  {name:'The orchard', layout:'..#SW/...WA/#..../.B..#/..#.B'},
  {name:'Nutcracker', layout:'##B#./#..A./..S../.W..B/.W...'},
  {name:'Dewdrop', layout:'#..~./#..#B/#.DS./#.W~./.#...'},
  {name:'Thaw', layout:'....#/..S.W/#.#D./..#~#/.#B~.', original:'...##/..S.W/#..D./..#~#/.#B~.'},
  {name:'Rain dance', layout:'~...#/#..B./..~W./SDW#~/..#.B'},
  {name:'Marsh marigold', layout:'#..B~/.#.#./~S#BW/..D../.W..~'},
  {name:'Rushes', layout:'.BW../.B.../.~..S/#~.#~/#WD#.'},
  {name:'Water garden', layout:'~.B.#/W..~B/DS.../....#/.W~##'},
  {name:'After the rain', layout:'.W..~/..#~B/#..##/B..S./DW.~.'},
  {name:'Fairy ring', layout:'S.M#./.W##./....#/..#../..BM#'},
  {name:'Mushroom mail', layout:'....#/M.#.#/W..##/#...B/..S.M'},
  {name:'Moon gate', layout:'...W./.S.B./#.W#./.#MB./..#M.', original:'...W./.S.B./#.W#M/.#MB./..#..'},
  {name:'Quiet crossing', layout:'#B.../.M.../##.W#/..M.S/..BW.'},
  {name:'Wild thyme', layout:'W..#./MW.#./...#./#B.BS/.M...'},
  {name:'Night flight', layout:'..##./..S../B..../M#W.#/B..WM'},
  {name:'Mist garden', layout:'.W#../M~.B./B..W./.SD~#/M##..'},
  {name:'Lily pools', layout:'W...#/~~M#./D..#B/W#.B./.SM..'},
  {name:'Starlit pond', layout:'.##.B/~.B#./W.M../.~#.W/.D.SM'},
  {name:'A third wish', layout:'S.W.M/...../..M.#/AB#W./BBW.#'},
  {name:'Briar patch', layout:'M.##./.B.../A.SM./WW.../#BW.B', original:'M..#./.B.../A.SM./WW..#/#BW.B'},
  {name:'Harvest moon', layout:'M..../.BB.W/AM.../B#.#./.WWS#'},
  {name:'Secret spring', layout:'SA.../MBWWD/..##B/~..W~/M..B.'},
  {name:'Fern maze', layout:'#W.WD/MA.MS/...../B..W./B#~B~'},
  {name:'Solstice', layout:'W.D.#/MW..#/.A~.S/W~.B./.BB.M'},
  {name:'The last lantern', layout:'...WM/W.BD~/~..SB/.#.WM/BA..#'},
];

// Keep the published draft's UTC sequence independent of campaign tuning.
export function dailyBed(day){
  const bed=beds[5+(day*13)%35];
  return {source:bed.original??bed.layout, symmetry:1+Math.floor(day/35)%7};
}

// Zero-based, half-open campaign ranges shared with the isolated verifier.
export const chapters=[[0,10],[10,17],[17,24],[24,30],[30,40]];
