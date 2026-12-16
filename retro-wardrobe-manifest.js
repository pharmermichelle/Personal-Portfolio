// Local decorations only. Account wearables stay in RetroGearWearables.
window.retroWardrobe = (() => {
  const sets = [
    ['ranger','Trail Ranger','#59c39e','#ffd695','hood','cape','staff','fox'],
    ['mage','Prism Mage','#906ee8','#8ffaff','hat','wings','wand','orb'],
    ['knight','Sun Knight','#e49b41','#fff3bc','helm','cape','shield','dragon'],
    ['arcade','Neon Racer','#e64596','#79ffff','cap','wings','stick','orb'],
    ['robot','Circuit Pilot','#567bd9','#8effaf','helm','jets','wand','bot'],
    ['orbit','Star Captain','#775baf','#ffda8a','helm','jets','flag','bot'],
    ['pirate','Coral Corsair','#cc5168','#ffe899','tricorn','cape','flag','fox'],
    ['rink','Ice Comet','#269eca','#e7fcff','cap','jets','stick','bot'],
    ['wild','Fox Scout','#d76b40','#fff1bf','ears','cape','staff','fox'],
    ['haunt','Moon Specter','#7252bc','#ccff7a','hood','wings','wand','dragon'],
    ['winter','Snow Festival','#357ab6','#efffff','hat','wings','flag','orb'],
    ['silly','Banana Baron','#f5bd35','#fffcb6','crown','cape','shield','dragon']
  ];
  // Free PNG capsules use the same slot order and canvas as SVG sets.
  const slots=['Backdrop','Cloak','Headwear','Jacket','Trousers','Visor','Prop','Companion','Frame'];
  /* OpenArt delivery spec for a complete free collection
   * Add {id:"aurora",name:"Aurora Courier"} only after all nine PNGs ship.
   * Stable lowercase kebab-case ID, unique across sets and capsules.
   * assets/wardrobe/<id>-<lowercase slot>.png, no account item IDs.
   * 720 × 976 RGBA PNG, sRGB, straight alpha, no matte, text or watermark.
   * Full untrimmed canvas at 4x. All anchors below are 180 × 244 units.
   * Draw each layer alone. Front-facing body centered x90, head y20–112,
   * torso y108–185, legs y185–218, feet y231. Test all nine silhouettes.
   * Paint order: backdrop (rounded inset 4), cloak (shoulders 90,106),
   * existing avatar with account gear, headwear (brim y38, center x90),
   * jacket (52,120 to 128,181), trousers (59,183 to 120,209), visor
   * (glasses center 90,71, transparent lenses), prop (grip 144,156),
   * companion (floor 23,229), frame (4-unit inset, transparent center).
   * Keep eyes and hands legible. No baked avatar or cast shadow on gear.
   * Strip metadata, losslessly optimize, target 40 KiB per layer, 96 KiB max.
   * One collection per delivery. Fixed PNG colors, SVG palettes only.
   */
  const capsules=[
    {id:"aurora",name:"Aurora Courier"},
    {id:"deepsea",name:"Deep Sea Adventurer"},
    {id:"clockwork",name:"Clockwork Inventor"}
  ];
  return {sets,slots,capsules};
})();
