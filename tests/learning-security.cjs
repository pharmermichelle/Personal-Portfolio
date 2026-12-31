const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.RETRO_TEST_CHROMIUM ||
      (process.env.CI ? undefined : "/usr/bin/chromium"),
  });
  try {
    const page = await browser.newPage();
    const url = "http://127.0.0.1:4177/gamehub/learning/";
    const forbidden = [];
    await page.context().route("**/*", (r) => {
      const u = r.request().url();
      if (u.startsWith(url) && !u.includes("probe")) return r.continue();
      forbidden.push(u);
      return r.abort();
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.setItem("sentinel", "private");
      document.cookie = "test=private";
      window.canary = "private";
    });
    for (const [id, field, action, invalid] of [
      [
        "homepage-hero",
        "code",
        "check",
        [
          "<script>parent.canary=0</script>",
          '<img src="/probe">',
          '<form action="https://example.invalid"></form>',
          "<em>".repeat(7),
        ],
      ],
      [
        "style-studio",
        "code",
        "check",
        [
          '@import "https://example.invalid";',
          "main{color:url(/probe)}",
          "h1{animation:spin infinite}",
        ],
      ],
      [
        "script-arcade",
        "gamecode",
        "run",
        [
          "while(true){}",
          "parent.canary=0",
          'fetch("/probe")',
          "localStorage.clear()",
          "x".repeat(501),
        ],
      ],
      [
        "python-playground",
        "py",
        "run",
        [
          "import js",
          "while True: pass",
          'print("A"*10000000)',
          'open("probe")',
        ],
      ],
    ]) {
      await page.goto(url + "#" + id);
      const edit = page.locator("#" + field);
      await edit.waitFor();
      for (const bad of invalid) {
        await edit.fill(bad);
        await page.click("#" + action);
        assert.ok(await page.innerText("#feedback"));
        if (field === "code")
          assert.equal(await page.getAttribute("iframe", "srcdoc"), null);
      }
      if (field === "code") {
        await edit.fill(
          id === "homepage-hero"
            ? "<h1>Planet</h1>"
            : "h1{font-size:24px;color:#121234}",
        );
        await page.click("#check");
        await page.frameLocator("iframe").locator("h1").waitFor();
        const frame = page.frames().find((f) => f.url() === "about:srcdoc");
        assert.deepEqual(
          await frame.evaluate(() =>
            [
              () => parent.canary,
              () => localStorage.sentinel,
              () => document.cookie,
              () => parent.document.title,
            ].map((get) => {
              try {
                return get();
              } catch (e) {
                return e.name;
              }
            }),
          ),
          Array(4).fill("SecurityError"),
        );
      }
    }
    for (const [game, bad] of [
      ["homepage-hero", '<a href="https://example.invalid">X</a>'],
      ["style-studio", "body { background-color:url(/probe) }"],
      ["script-arcade", "parent.canary=0"],
      ["python-playground", "import js"],
    ]) {
      await page.goto(url + "#" + game);
      await page.waitForSelector('article[data-game="' + game + '"]');
      await page.selectOption("#level", "14");
      await page.locator("#board textarea").fill(bad);
      await page.locator("#check,#testcode").click();
      assert.ok(await page.innerText("#feedback"));
      if (await page.locator("iframe").count())
        assert.equal(await page.getAttribute("iframe", "srcdoc"), null);
    }
    await page.selectOption("#level", "0");
    await page.click("#reset");
    const py = page.locator("#py");
    await py.fill("coins = 3\nprint(coins * 4)");
    // Simulate a stalled interpreter using a local test fixture, never learner code.
    await page.route("**/python-worker.js", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: "onmessage=()=>{while(true){}}",
      }),
    );
    await page.click("#run");
    await page.getByText(/Python unavailable/).waitFor({ timeout: 16000 });
    await page.unroute("**/python-worker.js");
    await page.click("#run");
    await page.getByText(/Lesson complete/).waitFor();
    assert.deepEqual(
      await page.evaluate(() => [window.canary, localStorage.sentinel]),
      ["private", "private"],
    );
    await page.route("**/heap-check.js", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: String.raw`
import {loadMicroPython} from './runtime/micropython.mjs'
const py=await loadMicroPython({url:new URL('./runtime/micropython.wasm',location.href).href,heapsize:262144,stdout:s=>postMessage(Number(s))})
py.runPython("try:\n    bytearray(1048576)\nexcept MemoryError:\n    print(6*7)")
`,
      }),
    );
    const recovery = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const w = new Worker("./heap-check.js", { type: "module" });
          const timer = setTimeout(() => {
            w.terminate();
            reject(Error("Heap check deadline"));
          }, 15000);
          w.onmessage = (e) => {
            clearTimeout(timer);
            w.terminate();
            resolve(e.data);
          };
          w.onerror = () => {
            clearTimeout(timer);
            w.terminate();
            reject(Error("Heap fixture failed"));
          };
        }),
    );
    assert.equal(recovery, 42);
    assert.deepEqual(forbidden, []);
    console.log("Isolation, timeout and recovery passed");
  } finally {
    await browser.close();
  }
})();
