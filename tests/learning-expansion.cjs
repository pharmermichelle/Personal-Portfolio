const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const url = "http://127.0.0.1:4177/gamehub/learning/";
const site =
  '<header><h1>Station</h1></header><nav><a href="#posts">Log</a></nav><main><p>Welcome</p><ul><li>a</li><li>b</li></ul><ol><li>go</li><li>land</li></ol><figure>★<figcaption>Star</figcaption></figure><article id="posts"><h2>Flight</h2><p>Hi</p><time>2024-02-29</time></article><section><h2>Trip</h2><p>Fly</p></section><blockquote>Wow</blockquote></main><footer>By Ace</footer>';
const theme =
  "body{background-color:#ffffff;color:#222222;font-family:serif}main{display:grid;grid-template-columns:repeat(auto-fit, minmax(12rem, 1fr));padding:20px;border:2px solid}h1{text-align:center;font-size:clamp(1.5rem, 5vw, 3rem);animation:pulse 2s 2}h1:hover{transform:scale(1.1)}";
const fixes = [
  '<a href="#log">Log</a>',
  "<ul><li>Map</li></ul>",
  ".ship { color: gold; }",
  "p { padding: 12px; }",
  "p { color: red; } p { color: red; }",
  "if (lives === 0) end();",
  'items = ["key", "map"]\nprint(items[1])',
  "for (let i = 0; i < 3; i++) fire();",
  'if score >= 10: print("gold")\nelif score >= 5: print("silver")',
  "coins = 7\nprint(coins // 2)",
  "let hits = 0; function hit() { hits++; }",
  "let score = 0; function hit() { score += 2; if (score >= 6) win(); }",
];
const routes = [
  "FFLFF",
  "FRFLFF",
  "4F",
  "3FR2F",
  "4F?FF",
  "FFRFFRFF",
  "4F?2F?FF",
  "AA",
  "3FLFFRF",
  "AALFF",
  "4F?2F?4F?FF",
  "4F?2F?4F?4F?AA",
];
const science = [
  "solid",
  "gas",
  "droplets",
  "photosynthesis",
  "increases",
  "lungs",
  "increases",
  "small intestine",
  "halves",
  "longer",
  "one quarter",
  "27 years",
];
const terms =
  "knight knee write cake kite hope boxes berries mice jumped carried went unfair replay misread careful fearless kindness sea their two rapid tiny silent empty narrow scarce planet forest puzzle shelter drought nocturnal libraries rewrite brave".split(
    " ",
  );
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.RETRO_TEST_CHROMIUM ||
      (process.env.CI ? undefined : "/usr/bin/chromium"),
  });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 800 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url);
    const games = await p
      .locator(".grid article:nth-child(-n+2) a")
      .evaluateAll((as) => as.map((a) => a.hash.slice(1)));
    assert.equal(games.length, 12);
    const { chase, dungeon } = await p.evaluate(async () => {
      const { chase, dungeon } = await import("./games.js");
      return { chase, dungeon };
    });
    for (const id of games) {
      if (process.env.ONLY && !id.includes(process.env.ONLY)) continue;
      await p.goto(url + "#" + id);
      await p.waitForSelector('article[data-game="' + id + '"]');
      for (let k = 0; k < 12; k++) {
        const info = id + " " + (k + 4);
        await p.selectOption("#level", String(k + 3));
        await p.waitForSelector("#board");
        const vals = [2, 3, 4].map(
          (a) =>
            ({
              "math-mine": [
                a + 27,
                a + 32,
                a * (a + 1),
                a + 1,
                a + 3,
                9 - a,
                a,
                (a + 9) / 10,
                (a * 100 - 12) / 100,
                (35 * a) / 100,
                3 * a,
                2 * a,
              ],
              "geometry-quest": [
                a * 3,
                a * 4,
                a * 45,
                90 - a * 10,
                180 - a * 20,
                -a,
                4 * a + 2,
                a * (a + 1),
                a + 1,
                a * (a + 1),
                3 * a * (a + 1),
                2 * a * a,
              ],
              "cash-register-rush": [
                25 * a + 10,
                500 * a + 50,
                65 * a,
                120 * a + 70,
                1000 - 135 * a,
                75 * a,
                99 * a,
                120 * a,
                190 * a,
                210 * a,
                160 * a,
                2000 - 330 * a,
              ],
            })[id]?.[k],
        );
        const code = id === "python-playground" ? dungeon[k][0] : chase[k][0];
        const guess =
          id === "python-playground"
            ? [
                "Nova",
                "5",
                "3",
                "enter",
                "key",
                "2",
                "3",
                "2",
                "8",
                "0",
                "escape",
                "escape",
              ][k]
            : chase[k][4];
        await p
          .evaluate(
            ({
              id,
              k,
              code,
              guess,
              site,
              theme,
              fixes,
              routes,
              science,
              terms,
              vals,
            }) => {
              const board = document.querySelector("#board");
              const $ = (s) => board.querySelector(s);
              function press(label) {
                const button = Array.from(
                  board.querySelectorAll("button"),
                ).find((b) => b.textContent === label);
                if (!button) throw Error("Missing " + label);
                button.click();
              }
              if (id === "homepage-hero" || id === "style-studio") {
                $("#code").value = id === "homepage-hero" ? site : theme;
                $("#check").click();
              } else if (id === "robot-logic") {
                for (const token of routes[k].match(/[234]?F|./g)) press(token);
                press("Run plan");
              } else if (id === "debug-detective") {
                $("textarea").value = fixes[k];
                press("Test fix");
              } else if ($("#testcode")) {
                $("textarea").value = code;
                $("input").value = guess;
                press("Test");
                if (id === "script-arcade" && k === 3)
                  for (const c of "RLLLL") press(c === "R" ? "Right" : "Left");
                if (id === "script-arcade" && k === 7)
                  for (const name of ["Right", "Jump", "Right"]) press(name);
                if (id === "script-arcade" && k === 11)
                  for (const c of "RRRRLLL")
                    press(c === "R" ? "Right" : "Left");
              } else if (id === "science-lab-99") {
                press(science[k]);
                press("yynynnyynnyy"[k] === "y" ? "yes" : "no");
              } else
                for (let j = 0; j < 3; j++) {
                  $("input").value =
                    id === "type-invaders"
                      ? $("output").textContent
                      : id === "word-wizard"
                        ? terms[k * 3 + j]
                        : id === "cash-register-rush"
                          ? vals[j] / 100
                          : vals[j];
                  $("form").requestSubmit();
                }
            },
            {
              id,
              k,
              code,
              guess,
              site,
              theme,
              fixes,
              routes,
              science,
              terms,
              vals,
            },
          )
          .catch((e) => {
            throw Error(info + " " + e);
          });
        if (id === "python-playground")
          await p.waitForFunction(
            () => document.querySelector("#feedback").textContent.length > 0,
          );
        assert.match(
          await p.innerText("#feedback"),
          /Lesson complete/,
          info + " " + (await p.innerText("#feedback")),
        );
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          info,
        );
        if (k === 11 && (await p.getByText(/^Download/).count())) {
          const [download] = await Promise.all([
            p.waitForEvent("download"),
            p.getByText(/^Download/).click(),
          ]);
          const path = await download.path();
          if (id === "python-playground")
            assert.match(
              execFileSync("python3", [path], {
                input: "search\nrest\nsearch\n",
                encoding: "utf8",
              }),
              /escape/,
            );
          else {
            const offline = await b.newPage();
            await offline.context().setOffline(true);
            await offline.setContent(fs.readFileSync(path, "utf8"));
            assert(await offline.locator("h1").count());
            if (id === "script-arcade") {
              for (const key of "RRRRLLL")
                await offline.keyboard.press(
                  key === "R" ? "ArrowRight" : "ArrowLeft",
                );
              assert.match(await offline.innerText("#row"), /win/);
            }
            await offline.close();
          }
        }
      }
      console.log(id, "passed");
    }
    if (!process.env.ONLY) {
      await p.goto(url + "#journey");
      await p.reload();
      await p.waitForSelector("#journey");
      assert.equal(
        await p
          .locator("#journey a")
          .filter({ hasText: "12 / 15 lessons" })
          .count(),
        12,
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
