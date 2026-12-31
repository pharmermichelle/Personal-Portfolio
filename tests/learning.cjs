const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.RETRO_TEST_CHROMIUM ||
      (process.env.CI ? undefined : "/usr/bin/chromium"),
  });
  try {
    const p = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 360, height: 800 },
    });

    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    const url = "http://127.0.0.1:4177/gamehub/learning/";
    await p.route("**/*", (r) =>
      r.request().url().startsWith(url) ? r.continue() : r.abort(),
    );
    async function open(id) {
      await p.goto(url + "#" + id);
      await p.waitForFunction(
        (id) =>
          document.querySelector("#level") &&
          location.hash === "#" + id &&
          document.querySelector("article")?.dataset.game === id,
        id,
      );
      await fit();
    }
    async function fit() {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    async function complete(i) {
      assert.match(await p.innerText("#feedback"), /Lesson complete/);
      await p.reload();
      assert.equal(await p.inputValue("#level"), String(i + 1));
      await fit();
    }
    await open("type-invaders");
    await p.locator(".skip").focus();
    await p.keyboard.press("Enter");
    assert.equal(await p.evaluate(() => document.activeElement.id), "main");
    await p.check("#practice");
    await p.fill("#fire", "x");
    assert.match(await p.innerText("#feedback"), /Try f/);
    for (let mode of [true, false]) {
      if (!mode) await p.uncheck("#practice");
      for (let i = 0; i < (mode ? 1 : 3); i++) {
        for (let j = 0; j < 3; j++)
          await p
            .locator("#fire")
            .pressSequentially(await p.innerText("#target"));
        if (mode) {
          assert.match(await p.innerText("#feedback"), /Great practice/);
          assert.equal(await p.evaluate(() => localStorage.length), 0);
        } else await complete(i);
      }
    }
    await open("math-mine");
    for (const [i, paths] of [
      ["002", "001", "012"],
      ["02", "002", "000"],
      ["02", "001", "002"],
    ].entries()) {
      for (const path of paths)
        for (const n of path)
          await p
            .locator("#board button")
            .nth(+n)
            .evaluate((b) => b.click());
      await complete(i);
    }
    await open("word-wizard");
    for (const [i, words] of [
      ["flame", "spark", "magic"],
      ["moon", "wand", "cloak"],
      ["fragile", "vanish", "ancient"],
    ].entries()) {
      for (const word of words) {
        if (!i) await p.click("#hide");
        await p.fill("#spell", "x");
        await p.press("#spell", "Enter");
        assert.match(await p.innerText("#feedback"), /Letter 1/);
        await p.fill("#spell", word);
        await p.press("#spell", "Enter");
      }
      await complete(i);
    }
    await open("homepage-hero");
    async function project(source, bad) {
      await p.fill("#code", bad);
      await p.click("#check");
      assert.equal(await p.locator("#download").isDisabled(), true);
      await p.fill("#code", source);
      await p.click("#check");
      assert.equal(await p.locator("iframe").getAttribute("sandbox"), "");
      assert.match(await p.innerText("#feedback"), /Lesson complete/);
      await p.frameLocator("iframe").locator("h1").waitFor();
      await Promise.all([p.waitForEvent("download"), p.click("#download")]);
      await p.click("#stop");
      assert.equal(await p.locator("iframe").getAttribute("srcdoc"), null);
    }
    for (let i = 0; i < 3; i++) {
      await project(
        "<h1>Sky</h1>" +
          (i ? "<p><strong>Stars</strong></p>" : "") +
          (i === 2 ? "<ul><li>a</li><li>b</li></ul>" : ""),
        '<img src="https://example.com/">',
      );
      await complete(i);
    }
    await open("style-studio");
    for (let i = 0; i < 3; i++) {
      await project(
        "h1{color:#225577;font-size:32px;transition:transform 0.2s}" +
          (i ? "main{display:grid;grid-template-columns:1fr 1fr}" : "") +
          (i === 2 ? "h1:hover{transform:scale(1.2)}" : ""),
        "h1{color:url(https://example.com)}",
      );
      await complete(i);
    }
    await open("robot-logic");
    for (const [i, path] of ["0010", "212", "12120"].entries()) {
      for (const n of path)
        await p
          .locator("#board .row")
          .first()
          .locator("button")
          .nth(+n)
          .evaluate((b) => b.click());
      await p.getByText("Run", { exact: true }).click();
      await complete(i);
    }
    await open("geometry-quest");
    async function tap(selector, n = 0) {
      await p
        .locator(selector)
        .nth(n)
        .evaluate((b) => b.click());
    }
    for (const [i, paths] of [
      ["00", "0000"],
      ["12", "023"],
      ["011", "222"],
    ].entries()) {
      for (const path of paths) {
        for (const n of path)
          await tap(i === 1 ? "#shape button" : "#board .row button", +n);
        await tap("#verify");
      }
      await complete(i);
    }
    await open("cash-register-rush");
    for (const [i, paths] of [
      ["0111", "00113"],
      ["001", "2"],
      ["00", "1"],
    ].entries()) {
      for (const path of paths) {
        await tap("#pay");
        assert.match(await p.innerText("#feedback"), /due/);
        for (const n of path) await tap("#board .row button", +n);
        await tap("#pay");
      }
      await complete(i);
    }
    await open("science-lab-99");
    for (const [i, paths] of [
      ["1", "3"],
      ["201", "210"],
      ["1", "4"],
    ].entries()) {
      for (const path of paths) {
        for (const n of path) await tap("#board .row button", +n);
        await tap("#record");
      }
      await complete(i);
    }
    await open("script-arcade");
    for (let i = 0; i < 3; i++) {
      await p.fill("#gamecode", "while(true){}");
      await tap("#run");
      assert.match(await p.innerText("#feedback"), /starter/);
      await p.fill(
        "#gamecode",
        [
          "let score = 0;",
          "const goal = 5;",
          "function catchStar() {",
          "  score += 2;",
          ...(i === 2 ? ["  if (score >= goal) win();"] : []),
          "}",
        ].join(String.fromCharCode(10)),
      );
      await tap("#run");
      for (let n = 0; n < (i === 2 ? 3 : 1); n++) await tap("#sky button");
      await complete(i);
    }
    await open("python-playground");
    await tap("#run");
    await tap("#stop");
    assert.equal(await p.innerText("#console"), "Stopped");
    for (let i = 0; i < 3; i++) {
      const starter = await p.inputValue("#py");
      await p.fill("#py", "import js");
      await tap("#run");
      assert.match(await p.innerText("#feedback"), /syntax/);
      await p.fill(
        "#py",
        starter
          .replace(" + ", " * ")
          .replace(" > ", " >= ")
          .replace("range(2)", "range(3)")
          .replace("+=", "-="),
      );
      await tap("#run");
      await p.waitForFunction(
        () =>
          !document.querySelector("#console").textContent.includes("Loading"),
        null,
        { timeout: 15000 },
      );
      console.log(await p.innerText("#console"));
      await complete(i);
    }
    await open("debug-detective");
    for (let i = 0; i < 3; i++) {
      await tap("#inspect");
      assert.match(await p.innerText("#report"), /line/);
      const s = await p.inputValue("#repair");
      await p.fill(
        "#repair",
        s
          .replace("h2", "h1")
          .replace(" = red", ": red")
          .replace("==", "=")
          .replace("-=", "+=")
          .replace("> ", ">= "),
      );
      await tap("#inspect");
      await complete(i);
    }
    await p.goto(url + "#journey");
    await p.reload();
    await p.waitForSelector("#journey");
    assert.equal(
      await p
        .locator("#journey a")
        .filter({ hasText: "3 / 15 lessons" })
        .count(),
      12,
    );
    for (const width of [320, 768, 1366]) {
      await p.setViewportSize({ width, height: 820 });
      await fit();
    }
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("disabled");
        },
      }),
    );
    await p.reload();
    await p.waitForSelector("#journey");
    assert.match(await p.innerText("#notice"), /unavailable/);
    assert.deepEqual(errors, []);
    console.log("Learning checks passed");
  } finally {
    await browser.close();
  }
})();
