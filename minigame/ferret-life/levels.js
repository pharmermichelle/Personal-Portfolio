import { livingRoom, diningRoom, kitchen, bedroom } from "./maps.js?v=house-122";

const originalGoal = { apple: 10, yarn: 5, coin: 5 };
export const LEVELS = [
  { name: "Round 1 – Living Room", room: livingRoom, goal: originalGoal },
  { name: "Round 2 – Dining Room", room: diningRoom, goal: originalGoal },
  { name: "Round 3 – Kitchen", room: kitchen, goal: { apple: 8, yarn: 4, coin: 6 } },
  { name: "Round 4 – Bedroom", room: bedroom, goal: { apple: 5, yarn: 9, coin: 6 } },
];
