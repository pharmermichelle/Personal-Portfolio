import { register } from "./catalog.js";
const policy =
  '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; base-uri &apos;none&apos;; form-action &apos;none&apos;">';
const base =
  "body{font:20px system-ui;background:#fff4ce;color:#2d205a;padding:12px;overflow-wrap:anywhere}h1{font-family:monospace}";
function editor(starter, validate) {
  return ({ i, board, $, finish, feedback, signal }) => {
    board.innerHTML =
      '<label>Project code • 3000 characters max<textarea id="code" rows="6" maxlength="3000" spellcheck="false"></textarea></label><p>Use made-up details. Edits stay here until you reset or leave.</p><iframe sandbox title="Live project" referrerpolicy="no-referrer"></iframe><div class="row"><button id="check">Check project</button><button id="stop">Stop preview</button><button id="download">Download HTML</button></div>';
    const code = $("code"),
      frame = board.querySelector("iframe");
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
      stop();
      try {
        const [body, css, why] = validate(code.value, i);
        problem = why;
        source =
          '<!doctype html><html lang="en"><head>' +
          policy +
          "<title>My pixel page</title><style>" +
          base +
          css +
          "</style></head><body>" +
          body +
          "</body></html>";
        frame.srcdoc = source;
        $("download").disabled = false;
        feedback("");
      } catch (e) {
        problem = e.message;
        feedback(problem);
      }
    }
    code.oninput = () => {
      stop();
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
  "Homepage Hero",
  "Code and keep a personal HTML page.",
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
  "lab",
);
