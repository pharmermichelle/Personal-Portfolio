// The worker selects only developer-authored programs by index.
export const dungeon = [
  [
    'hero = "Nova"\nprint(hero)',
    '"Nova"',
    "Name the explorer Nova. Use a string literal.",
    "Text needs matching quotes.",
  ],
  [
    "food = 2\nfood += 3\nprint(food)",
    "+=",
    "Gain three rations without discarding the original two.",
    "Augmented assignment keeps the old value.",
  ],
  [
    "gold = 11\nprint(gold // 3)",
    "//",
    "How many whole potions cost three gold each? Use floor division.",
    "Keep only the complete groups.",
  ],
  [
    'keys = 1\nif keys >= 1:\n    print("enter")',
    ">=",
    "Allow one or more keys to open the door.",
    "Include the boundary value.",
  ],
  [
    'bag = ["map", "key"]\nprint(bag[1])',
    "1",
    "Print the second inventory item.",
    "Indices start at zero.",
  ],
  [
    'bag = ["map"]\nbag.append("lamp")\nprint(len(bag))',
    "append",
    "Add the lamp to the end of the inventory.",
    "Call the list method that adds one item.",
  ],
  [
    "roll = 8\nprint(roll % 6 + 1)",
    "%",
    "Map a sample random integer to a die face with remainder then add one.",
    "Eight contains one full group of six.",
  ],
  [
    "health = 5\nfor turn in range(3):\n    health -= 1\nprint(health)",
    "range(3)",
    "Repeat the hazard exactly three times with range.",
    "The stop value is excluded.",
  ],
  [
    "def attack(power):\n    return power * 2\nprint(attack(4))",
    "return",
    "Send double power back to the caller.",
    "Printing inside the function would give the caller None.",
  ],
  [
    "health = 2\ndamage = 5\nhealth = max(0, health - damage)\nprint(health)",
    "max",
    "Clamp health so it cannot fall below zero.",
    "Select the larger of zero and the damaged value.",
  ],
  [
    'keys = 2\nhealth = 1\nif keys >= 2 and health > 0:\n    print("escape")',
    "and",
    "Require both enough keys and positive health.",
    "Both conditions must be true.",
  ],
  [
    `health = 3
keys = 0
for turn in range(3):
    move = input("search or rest? ")
    if move == "search":
        keys += 1
        health -= 1
    else:
        health = min(3, health + 1)
if keys >= 2 and health > 0:
    print("escape")
else:
    print("trapped")`,
    ["range(3)", "keys += 1", "health -= 1", "keys >= 2 and health > 0"],
    "Build a three-turn escape. Search earns one key and costs one health. Escape with two or more keys and positive health. Predict search, rest, search.",
    "Track keys and health separately. Rest heals one up to three.",
  ],
];
export const chase = [
  [
    "let x = 0;",
    "0",
    "Start at the leftmost tile.",
    "Number five tiles from zero.",
    "0",
  ],
  [
    "let x = 2;\nx += 1;",
    "+=",
    "Move one tile right.",
    "Add to the existing coordinate.",
    "3",
  ],
  [
    "let x = 4;\nconst step = 2;\nx -= step;",
    "-=",
    "Move left by the step size.",
    "Subtract the step.",
    "2",
  ],
  [
    "let x = 4;\nx = Math.min(4, x + 1);",
    "Math.min",
    "Keep x at or below four.",
    "Pick the smaller value.",
    "4",
  ],
  [
    "const stars = [1, 4, 2];\nlet x = stars[1];",
    "1",
    "Select the second star.",
    "An array starts at index zero.",
    "4",
  ],
  [
    "let x = 2, target = 2;\nif (x === target) x = 0;",
    "===",
    "Use strict equality to detect a collision.",
    "Compare both value and type.",
    "0",
  ],
  [
    "let score = 3;\nscore += 2;",
    "+=",
    "Award two points without erasing prior hits.",
    "Use augmented addition.",
    "5",
  ],
  [
    "let lives = 3;\nlives--;",
    "--",
    "Remove exactly one life using postfix decrement.",
    "One collision costs one life.",
    "2",
  ],
  [
    "let score = 6;\nlet win = score >= 6;",
    ">=",
    "Win on reaching or passing six. Predict true or false.",
    "Include equality.",
    "true",
  ],
  [
    "let score = 8;\nfunction reset() { score = 0; }\nreset();",
    "reset();",
    "Call the reset function after defining it.",
    "A declaration alone does not execute the body.",
    "0",
  ],
  [
    "let streak = 3;\nlet score = 4;\nscore += streak * 2;",
    "streak * 2",
    "Add a bonus of twice the streak.",
    "Multiply before adding.",
    "10",
  ],
  [
    `let x = 0, score = 0;
const targets = [2, 4, 1];
function move(step) {
  x = Math.max(0, Math.min(4, x + step));
  if (x === targets[score]) score += 1;
  if (score === 3) win();
}`,
    ["x + step", "x === targets[score]", "score += 1", "score === 3"],
    "Complete movement, current-target collision, scoring and victory. Predict score after three right steps. Then collect the three stars.",
    "Targets are visited in order. Passing a collected star cannot earn it twice.",
    "1",
  ],
];
