// Original 16-step synthesized sketches. Notes are MIDI values, with 0 for a rest.
export const scores = {
  'pixel-rodeo': {
    beat: .19, voice: 'triangle',
    melody: [67, 71, 74, 71, 69, 72, 0, 76, 74, 71, 67, 69, 66, 69, 71, 0],
    bass: [43, 45, 43, 38],
  },
  'neon-overdrive': {
    beat: .135, voice: 'sawtooth',
    melody: [64, 0, 76, 71, 67, 74, 76, 0, 62, 74, 69, 0, 65, 72, 71, 67],
    bass: [40, 43, 38, 41],
  },
  'heavy-pixel': {
    beat: .155, voice: 'square',
    melody: [52, 52, 0, 58, 55, 52, 64, 0, 50, 50, 0, 53, 57, 55, 52, 0],
    bass: [40, 40, 38, 43],
  },
  'arcade-origins': {
    beat: .205, voice: 'square',
    melody: [72, 76, 79, 84, 0, 81, 77, 72, 74, 77, 81, 86, 0, 83, 79, 74],
    bass: [48, 53, 50, 55],
  },
};
