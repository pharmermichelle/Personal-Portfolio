import { register } from "./catalog.js";
const policy =
  '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; base-uri &apos;none&apos;; form-action &apos;none&apos;">';
const base =
  "body{font:20px system-ui;background:#fff4ce;color:#2d205a;padding:12px;overflow-wrap:anywhere}h1{font-family:monospace}";
export function editor(starter, validate) {
  return ({ i, board, $, finish, feedback, signal }) => {
    board.innerHTML =
      '<label>Project code • 3000 characters max<textarea id="code" rows="6" maxlength="3000" spellcheck="false"></textarea></label><p>Use made-up details. Edits stay here until you reset or leave.</p><template><iframe sandbox title="Live project" referrerpolicy="no-referrer"></iframe></template><div class="row"><button id="check">Check project</button><button id="stop">Stop preview</button><button id="download">Download HTML</button></div>';
    const code = $("code"),
      slot = board.querySelector("template"),
      frame = slot.content.firstElementChild;
    code.value = starter[i];
    let source = "",
      problem = "",
      timer;
    function stop() {
      clearTimeout(timer);
      frame.removeAttribute("srcdoc");
      source = "";
      $("download").disabled = true;
    }
    signal.addEventListener("abort", () => clearTimeout(timer));
    function preview() {
      clearTimeout(timer);
      try {
        const [body, css, why] = validate(code.value.trim(), i);
        problem = why;
        source =
          '<!doctype html><html lang="en"><head>' +
          policy +
          '<meta name="viewport" content="width=device-width,initial-scale=1"><title>My pixel page</title><style>' +
          base +
          css +
          "</style></head><body>" +
          body +
          "</body></html>";
        if (frame.getAttribute("srcdoc") !== source) frame.srcdoc = source;
        $("download").disabled = false;
        feedback("");
      } catch (e) {
        stop();
        problem = e.message;
        feedback(problem);
      }
    }
    $("motion").addEventListener(
      "click",
      () => {
        if (source && !code.readOnly) preview();
      },
      { signal },
    );
    code.oninput = () => {
      clearTimeout(timer);
      $("download").disabled = true;
      timer = setTimeout(preview, 180);
    };
    $("stop").onclick = () => {
      stop();
      if (!code.readOnly) feedback("Stopped. Edit or check to preview again.");
    };
    $("check").onclick = () => {
      preview();
      if (problem) return feedback(problem);
      $("check").disabled = code.readOnly = true;
      finish();
    };
    $("download").onclick = () => {
      if (!source) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([source], { type: "text/html" }));
      a.download = "pixel-page.html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    preview();
    slot.replaceWith(frame);
  };
}
function html(text, i) {
  if (text.length > 3000) throw Error("Keep the page under 3000 characters.");
  const stack = [],
    counts = {};
  for (const token of text.split(/(<[^>]*>)/)) {
    if (!token.startsWith("<")) {
      if (token.includes("<")) throw Error("Close the tag with >.");
      if (token.trim() && stack.at(-1) === "ul")
        throw Error("Wrap list text in li tags.");
      continue;
    }
    const match = token.match(/^<(\/?)(h1|p|strong|ul|li|em)>$/);
    if (!match)
      throw Error("Use h1, p, strong, em, ul or li without attributes.");
    const [, end, name] = match;
    if (end) {
      if (stack.pop() !== name)
        throw Error("Check closing order near " + token);
    } else {
      const parent = stack.at(-1);
      if (
        name === "li"
          ? parent !== "ul"
          : parent === "ul" || (parent && !["strong", "em"].includes(name))
      )
        throw Error(
          "Place li inside ul and keep headings and paragraphs separate.",
        );
      if (stack.length >= 6) throw Error("Use fewer nested tags.");
      stack.push(name);
    }
  }
  if (stack.length)
    throw Error("Close " + stack.at(-1) + " with </" + stack.at(-1) + ">.");
  // Only the six attribute-free tags above can reach the parser.
  const doc = new DOMParser().parseFromString(text, "text/html");
  for (const name of ["h1", "p", "li", "p strong"])
    counts[name] = [...doc.querySelectorAll(name)].filter((el) =>
      el.textContent.trim(),
    ).length;
  return [
    text,
    "",
    counts.h1 !== 1
      ? "Give the page one nonempty h1 heading."
      : i > 0 && (!counts.p || !counts["p strong"])
        ? "Add a paragraph with important words inside strong tags."
        : i === 2 && counts.li < 2
          ? "Add at least two nonempty li items inside a ul."
          : "",
  ];
}
register(
  "homepage-hero",
  [
    [
      "Heading",
      "Wrap a fictional page title in h1 tags. Tags mark the beginning and end of content.",
      "Example: &lt;h1&gt;Pixel Park&lt;/h1&gt;",
    ],
    [
      "Emphasis",
      "Keep the title. Add a p paragraph with a strong phrase inside it.",
      "Example: &lt;p&gt;Visit &lt;strong&gt;Mars&lt;/strong&gt;!&lt;/p&gt;",
    ],
    [
      "Fan page",
      "Build a page from scratch with a heading, emphasized paragraph and a list of two favorite things.",
      "Use &lt;ul&gt;&lt;li&gt;Stars&lt;/li&gt;&lt;/ul&gt; with another li before the closing ul.",
    ],
  ],
  editor(["Pixel Park", "<h1>Pixel Park</h1>", ""], html),
);
function css(text, i) {
  const rules = {};
  if (text.length > 3000 || !/^[a-z0-9#.:;{}()\s-]*$/i.test(text))
    throw Error("Use simple CSS rules without links or imports.");
  const allowed = {
    color: /^#[a-f0-9]{6}$/i,
    "font-size": /^(1[6-9]|[23]\d|4[0-8])px$/,
    display: /^grid$/,
    "grid-template-columns": /^1fr 1fr$/,
    transition: /^transform 0\.[1-9]s$/,
    transform: /^scale\(1\.[1-3]\)$/,
  };
  let rest = text.trim();
  while (rest) {
    const match = /^(h1|main|h1:hover)\s*\{([^{}]*)\}/.exec(rest);
    if (!match)
      throw Error("Start a rule with h1, main or h1:hover and use braces.");
    const [, selector, body] = match;
    rest = rest.slice(match[0].length).trim();
    const rule = (rules[selector] ??= {});
    for (const declaration of body.split(";")) {
      if (!declaration.trim()) continue;
      const parts = declaration.split(":").map((s) => s.trim());
      const [name, value] = parts;
      if (
        parts.length !== 2 ||
        !Object.hasOwn(allowed, name) ||
        !allowed[name].test(value)
      )
        throw Error(
          "Check " +
            name +
            " and its value against the hint. Separate declarations with semicolons.",
        );
      rule[name] = value;
    }
  }
  const h = rules.h1,
    m = rules.main;
  const problem =
    !h?.color || !h["font-size"]
      ? "Set both heading color and font-size."
      : i > 0 && (!m?.display || !m["grid-template-columns"])
        ? "Set main to grid with two equal columns."
        : i === 2 && (!h.transition || !rules["h1:hover"]?.transform)
          ? "Transition transform on h1, then scale on hover."
          : "";
  const safe = Object.entries(rules)
    .map(
      ([s, props]) =>
        (s === "h1:hover" ? "h1:hover,h1:focus" : s) +
        "{" +
        Object.entries(props)
          .map(([k, v]) => k + ":" + v)
          .join(";") +
        "}",
    )
    .join("");
  const reduce = document.body.classList.contains("reduced");
  return [
    '<h1 tabindex="0">Star Club</h1><main><p>Moon</p><p>Sun</p></main>',
    safe +
      (reduce
        ? "h1{transition:none!important;transform:none!important}"
        : "@media(prefers-reduced-motion:reduce){h1{transition:none!important;transform:none!important}}"),
    problem,
  ];
}
const titleRule = "h1 { color: #412673; font-size: 32px; }";
register(
  "style-studio",
  [
    [
      "Type and color",
      "Style h1 with a six-digit hex color and a 16–48px font-size. Pick a dark color on cream.",
      "Try h1 { color: #223377; font-size: 30px; }",
    ],
    [
      "Layout",
      "Arrange the two main items in equal columns. Each fr takes one share of free space.",
      "main { display: grid; grid-template-columns: 1fr 1fr; }",
    ],
    [
      "Motion",
      "Build both rules again. Add a smooth transition to h1 and make it grow on hover. Tap or focus to try it with motion enabled.",
      "Use transition: transform 0.3s; in h1 and h1:hover { transform: scale(1.1); }. Include color, font-size and the two-column main grid.",
    ],
  ],
  editor(["h1 { }", titleRule + "\nmain { }", ""], css),
);
