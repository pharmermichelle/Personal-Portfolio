const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
const url = "http://127.0.0.1:4177/gamehub/learning/";
async function main() {
  const browser = await chromium.launch({
    executablePath:
      process.env.RETRO_TEST_CHROMIUM ||
      (process.env.CI ? undefined : "/usr/bin/chromium"),
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 720 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      if (r.request().url().startsWith(url)) return r.continue();
      errors.push(r.request().url());
      return r.abort();
    });
    await p.goto(url);
    const combinations = await p.evaluate(async () => {
      const { solve } = await import("./discovery/circuit.js");
      const values = [];
      for (const mode of ["Single", "Series", "Parallel"])
        for (const v of [3, 6])
          for (const r of [1000, 2000])
            for (const mask of [0, 1, 2, 3, 4, 5, 6, 7]) {
              const a = Boolean(mask & 1),
                b = Boolean(mask & 2),
                metal = Boolean(mask & 4);
              values.push({
                mode,
                v,
                r,
                a,
                b,
                metal,
                current: solve({ mode, v, r, a, b, metal }),
              });
            }
      return values;
    });
    assert.equal(combinations.length, 96);
    for (const {
      mode,
      v,
      r,
      a,
      b,
      metal,
      current: [left, right],
    } of combinations) {
      const supply = metal ? v : 0;
      if (mode === "Series") {
        assert.equal(left, right);
        assert.equal(((left + right) * r) / 1000, a && b ? supply : 0);
      } else {
        assert.equal((left * r) / 1000, a ? supply : 0);
        assert.equal((right * r) / 1000, mode === "Parallel" && b ? supply : 0);
      }
    }
    const games = await p
      .locator(".grid article:nth-child(3) a")
      .evaluateAll((nodes) => nodes.map((a) => a.hash.slice(1)));
    assert.equal(games.length, 6);
    await p.evaluate(() =>
      localStorage.setItem(
        "retro.learning.v1",
        JSON.stringify({ "type-invaders0": true }),
      ),
    );
    await p.reload();
    for (const [g, id] of games.entries()) {
      if (process.env.ONLY && !id.includes(process.env.ONLY)) continue;
      await p.goto(url + "#" + id);
      await p.waitForSelector('article[data-game="' + id + '"] .station');
      assert.equal(await p.locator("#level option").count(), 15);
      for (const i of [-1, ...Array.from({ length: 15 }, (_, n) => n)]) {
        const practice = i === -1,
          saved = practice
            ? await p.evaluate(() => localStorage.getItem("retro.learning.v1"))
            : null;
        await p.locator("#practice").setChecked(practice);
        await p.selectOption("#level", String(Math.max(0, i)));
        const desc = id + " " + (i + 1);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          desc + " narrow overflow",
        );
        await p
          .evaluate(
            ({ g, k }) => {
              const buttons = () =>
                Array.from(
                  document.querySelectorAll(".station button:enabled"),
                );
              const press = (label, partial = false) => {
                const b = buttons().find((b) =>
                  partial
                    ? b.textContent.startsWith(label)
                    : b.textContent === label,
                );
                if (!b)
                  throw Error(
                    "Missing " +
                      label +
                      " among " +
                      buttons()
                        .map((b) => b.textContent)
                        .join("/") +
                      " " +
                      document.querySelector("#feedback").textContent,
                  );
                b.click();
              };
              const rejected = () => {
                const s = document.querySelector("#feedback").textContent;
                if (!s || /Lesson complete|Great practice/i.test(s))
                  throw Error("Expected retry feedback, got " + s);
              };
              if (g === 0) {
                const years = [
                  "c. 3200 BCE|c. 2560 BCE|196 BCE",
                  "776 BCE|509 BCE|27 BCE",
                  "221 BCE|206 BCE|105 CE",
                  "c. 250|615|c. 900",
                  "7th century|762|1324",
                  "868|c. 1040|1377",
                  "1405|1492|1498",
                  "1519|1521|1577",
                  "1543|1609|1610",
                  "1776|1791|1804",
                  "1825|1844|1866",
                  "1849|1854|1855",
                  "1893|1918|1928",
                  "1947|1957|1994",
                  "1957|1961|1969",
                ][k].split("|");
                press(years[2] + " •", true);
                rejected();
                years.forEach((y) => press(y + " •", true));
                press(
                  [
                    "Mesopotamian",
                    "Augustus",
                    "Earlier",
                    "Maya communities",
                    "Plan water",
                    "Printed with",
                    "Indigenous",
                    "Compare Nahua",
                    "Some objects",
                    "Independence",
                    "Use a cable",
                    "Combine mapping",
                    "Eligibility",
                    "Explain each",
                    "Satellite,",
                  ][k],
                  true,
                );
              } else if (g === 1) {
                const answer = [
                  "Egypt",
                  "Paris",
                  "Asia",
                  "Peru",
                  "Ottawa",
                  "Canberra",
                  "Antarctica",
                  "Nairobi",
                  "Quito",
                  "0°",
                  "New Delhi",
                  "Brasília",
                  "New Zealand",
                  "East",
                  "Reykjavík",
                ][k];
                buttons()
                  .find((b) => b.textContent !== answer)
                  .click();
                rejected();
                press(answer);
                press("Land");
                rejected();
                const routes = [
                  "ES",
                  "WN",
                  "EEENN",
                  "SS",
                  "NN",
                  "SSS",
                  "ES",
                  "S",
                  "WWWW",
                  "ES",
                  "EES",
                  "WWSS",
                  "ESSS",
                  "ENN",
                  "EEEEENN",
                ];
                for (const dir of routes[k].replace(/[^EWNS]/g, ""))
                  press({ N: "North", S: "South", E: "East", W: "West" }[dir]);
                press("Land");
              } else if (g === 2) {
                const foods = [
                  "grass|rabbit|fox",
                  "algae|water flea|small fish",
                  "oak leaves|caterpillar|blue tit",
                  "kelp|sea urchin|sea otter",
                  "grass|zebra|lion",
                  "marsh grass|grasshopper|spider",
                  "grass|vole|hawk",
                  "willow leaves|beetle|songbird",
                  "algae|parrotfish|reef shark",
                  "sedge|lemming|snowy owl",
                  "aquatic plants|snail|duck",
                  "seeds|mouse|owl",
                  "nectar|butterfly|spider",
                  "algae|shrimp|snapper",
                  "leaves|insect|bird",
                ][k].split("|");
                press(foods[2]);
                rejected();
                foods.forEach((name) => press(name));
                if (k >= 10)
                  press(
                    ["duck", "mouse", "butterfly", "shrimp", "bird"][k - 10],
                  );
                press("Run season");
                rejected();
                const plan = [
                  "ff",
                  "cc",
                  "hh",
                  "ffcc",
                  "cch",
                  "fff",
                  "ffh",
                  "ff cchh",
                  "ffch",
                  "ffc",
                  "ffm",
                  "fhhm",
                  "ffcm",
                  "fcccm",
                  "ffcchhm",
                ][k];
                for (const t of plan.replace(" ", ""))
                  press(
                    {
                      f: "Plant food",
                      c: "Restore cover",
                      h: "Protect homes",
                      m: "Mix native plants",
                    }[t],
                  );
                press("Run season");
              } else if (g === 3) {
                press("Test grid");
                rejected();
                const state = [
                  "a",
                  "am",
                  "a",
                  "av",
                  "ar",
                  "abvl",
                  "b",
                  "abll",
                  "bvll",
                  "abvll",
                  "abvrl",
                  "avrll",
                  "ar",
                  "abrll",
                  "abrl",
                ][k];
                for (const t of state)
                  press(
                    {
                      a: "Switch A",
                      b: "Switch B",
                      v: "Supply",
                      m: "Bridge",
                      r: "Each load",
                      l: "Layout",
                    }[t],
                    true,
                  );
                press("Test grid");
              } else if (g === 4) {
                const sentences = [
                  "The|pilot|waves|.",
                  "Two|rockets|launch|.",
                  "A|silver|moon|rises|.",
                  "We|land|softly|.",
                  "Can|we|dock|?",
                  "The|satellite|orbits|Earth|.",
                  "Yesterday|the|crew|landed|.",
                  "The|pilot’s|helmet|fits|.",
                  "We|can’t|see|Mars|.",
                  "I|sent a signal|,|but|no one answered|.",
                  "When|the alarm rang|,|we|woke|.",
                  "Captain|,|check|the radar|.",
                  "The engines stopped|;|the lights stayed on|.",
                  "Pack|food|,|water|,|and|tools|.",
                  "Although|fuel was low|,|the crew|returned|safely|.",
                ];
                press("Transmit");
                rejected();
                for (const tile of sentences[k].split("|")) press(tile);
                press("Transmit");
                press(
                  [
                    "pilot",
                    "launch",
                    "silver",
                    "softly",
                    "?",
                    "orbits",
                    "landed",
                    "pilot’s",
                    "can’t",
                    "but",
                    "When",
                    "Captain",
                    ";",
                    "and",
                    "safely",
                  ][k],
                );
              } else {
                const names = "A1 B1 C1 A2 B2 C2 A3 B3 C3".split(" ");
                const solution = [
                  "12",
                  "137",
                  "252",
                  "159",
                  "1836",
                  "942",
                  "4917",
                  "326",
                  "9521",
                  "3654",
                  "138",
                  "789",
                  "37",
                  "4693",
                  "65943",
                ][k];
                const memory = document
                  .querySelector(".panel")
                  .textContent.slice(7)
                  .split(" → ");
                press("Hide and start");
                press("Unlock exhibit");
                rejected();
                const input =
                  k === 0 ? memory : Array.from(solution, (n) => names[+n - 1]);
                input.forEach((n) => press(n));
                press("Unlock exhibit");
              }
            },
            { g, k: Math.max(i, 0) },
          )
          .catch((e) => {
            throw Error(desc + " " + e);
          });
        assert.match(
          await p.innerText("#feedback"),
          practice ? /Great practice/ : /Lesson complete/,
          desc + " " + (await p.innerText("#feedback")),
        );
        if (practice)
          assert.equal(
            await p.evaluate(() => localStorage.getItem("retro.learning.v1")),
            saved,
          );
        if (i === 4 || i === 9 || i === 14) {
          await p.reload();
          await p.waitForSelector(".station");
          assert.equal(await p.inputValue("#level"), String((i + 1) % 15));
        }
      }
      console.log(id, "15 + practice passed");
    }
    if (!process.env.ONLY) {
      await p.goto(url + "#journey");
      await p.reload();
      await p.waitForSelector("#journey");
      assert.equal(
        await p
          .locator("#journey a")
          .filter({ hasText: "15 / 15 lessons" })
          .count(),
        6,
      );
      assert.match(await p.innerText("#journey"), /Type Invaders · 1 \/ 15/);
      for (const width of [320, 390, 768, 1366]) {
        await p.setViewportSize({ width, height: 800 });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main();
