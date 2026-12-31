const parts = [
  [
    "header",
    "Wrap your site title in a header and h1.",
    "<header><h1>Orbit Club</h1></header>",
    "header > h1",
  ],
  [
    "main",
    "Add a main landmark with an introductory paragraph.",
    "<main><p>Meet my imaginary crew.</p></main>",
    "main > p",
  ],
  [
    "ul",
    "Put two club interests in an unordered list.",
    "<ul><li>Planets</li><li>Comets</li></ul>",
    "ul > li",
    2,
  ],
  [
    "ol",
    "Write a two-step itinerary in reading order.",
    "<ol><li>Launch</li><li>Explore</li></ol>",
    "ol > li",
    2,
  ],
  [
    "figure",
    "Group a text illustration with a figcaption.",
    "<figure>★ ☾ ★<figcaption>Night sky</figcaption></figure>",
    "figure > figcaption",
  ],
  [
    "article",
    "Start a journal article with an h2 and a paragraph.",
    "<article><h2>First launch</h2><p>We have lift-off!</p></article>",
    "article > h2",
    "",
    "article > p",
  ],
  [
    "time",
    "Mark a date using time and YYYY-MM-DD.",
    "<time>2026-05-12</time>",
    "time",
  ],
  [
    "nav",
    "Link to the journal using a nav link and a matching destination.",
    '<nav><a href="#posts">Journal</a></nav>',
    "nav > a",
    "",
    "article#posts",
  ],
  [
    "section",
    "Group a topic in a section with an h2 and paragraph.",
    "<section><h2>Sky notes</h2><p>Mars is red.</p></section>",
    "section > h2",
    "",
    "section > p",
  ],
  [
    "blockquote",
    "Add a fictional visitor quote. Leave out identifying details.",
    "<blockquote>What an adventure!</blockquote>",
    "blockquote",
  ],
  [
    "footer",
    "Credit the fictional creator in a footer.",
    "<footer>Made by Moon Robot</footer>",
    "footer",
  ],
];
function page(n) {
  let items = parts.slice(0, n).map((p) => p[2]);
  if (n >= 8) {
    items[5] = items[5].replace("<article>", '<article id="posts">');
    items.splice(1, 0, items.splice(7, 1)[0]);
  }
  return items.join("\n");
}
function validPage(text, k) {
  if (text.length > 3000) throw Error("Keep the site below 3000 characters.");
  const stack = [];
  for (const token of text.split(/(<[^>]*>)/)) {
    if (!token.includes("<")) continue;
    const m =
      /^<(\/?)(header|h1|h2|main|p|strong|em|ul|ol|li|figure|figcaption|article|time|section|nav|a|blockquote|footer)([^>]*)>$/.exec(
        token,
      );
    if (!m) throw Error("Use only the structural tags in these lessons.");
    const [, end, tag, attr] = m;
    if (
      attr &&
      (end ||
        !(
          (tag === "a" && attr === ' href="#posts"') ||
          (tag === "article" && attr === ' id="posts"')
        ))
    )
      throw Error(
        "Only the journal fragment and its matching id are supported.",
      );
    if (end) {
      if (stack.pop() !== tag)
        throw Error("Check the closing order near " + token);
    } else {
      stack.push(tag);
      if (stack.length > 7) throw Error("Use fewer nested elements.");
    }
  }
  if (stack.length) throw Error("Close " + stack.at(-1) + ".");
  const doc = new DOMParser().parseFromString(text, "text/html");
  if (
    doc.querySelectorAll("h1").length !== 1 ||
    doc.querySelectorAll("main").length > 1 ||
    doc.querySelectorAll("#posts").length > 1
  )
    throw Error(
      "Use one page heading and avoid duplicate landmarks or destinations.",
    );
  for (const [, guide, , selector, count, also] of parts.slice(0, k + 1)) {
    if (
      [...doc.querySelectorAll(selector)].filter((el) => el.textContent.trim())
        .length < (count || 1) ||
      (also && !doc.querySelector(also)?.textContent.trim())
    )
      throw Error(guide);
  }
  if (k >= 6) {
    const date = doc.querySelector("time").textContent.trim();
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      throw Error("Use a real calendar date in YYYY-MM-DD format.");
  }
  if (k >= 7 && !doc.querySelector('nav a[href="#posts"]'))
    throw Error("Point the journal link to #posts.");
  return [text, "", ""];
}
const styles = [
  [
    "body",
    "background-color",
    "#fff4ce",
    "Choose a light six-digit hex background.",
    /^#[a-f0-9]{6}$/i,
  ],
  [
    "body",
    "color",
    "#241747",
    "Choose a dark hex text color. Aim for a contrast ratio of 4.5 or higher.",
    /^#[a-f0-9]{6}$/i,
  ],
  [
    "body",
    "font-family",
    "monospace",
    "Set the font family to monospace, serif or sans-serif.",
    /^(monospace|serif|sans-serif)$/,
  ],
  [
    "main",
    "padding",
    "16px",
    "Give the content 12–32px of inner space.",
    /^(1[2-9]|2\d|3[0-2])px$/,
  ],
  [
    "main",
    "border",
    "3px solid",
    "Draw a solid border between 1px and 5px.",
    /^[1-5]px solid$/,
  ],
  [
    "h1",
    "text-align",
    "center",
    "Center the heading horizontally.",
    /^center$/,
  ],
  ["main", "display", "grid", "Make the main content a grid.", /^grid$/],
  [
    "main",
    "grid-template-columns",
    "repeat(auto-fit, minmax(12rem, 1fr))",
    "Let columns wrap automatically. Use 12rem minimum and one fraction maximum.",
    /^repeat\(auto-fit,\s*minmax\(12rem,\s*1fr\)\)$/,
  ],
  [
    "h1",
    "font-size",
    "clamp(1.5rem, 5vw, 3rem)",
    "Scale type with viewport width between 1.5rem and 3rem.",
    /^clamp\(1\.5rem,\s*5vw,\s*3rem\)$/,
  ],
  [
    "h1:hover",
    "transform",
    "scale(1.1)",
    "Grow the heading by 10% on hover.",
    /^scale\(1\.1\)$/,
  ],
  [
    "h1",
    "animation",
    "pulse 2s 2",
    "Run the built-in pulse keyframes twice, two seconds each.",
    /^pulse 2s 2$/,
  ],
];
function luminance(hex) {
  return hex
    .slice(1)
    .match(/../g)
    .map((c) => parseInt(c, 16) / 255)
    .reduce(
      (s, v, i) =>
        s +
        [0.2126, 0.7152, 0.0722][i] *
          (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
      0,
    );
}
function theme(text, k) {
  if (text.length > 3000)
    throw Error("Keep the style sheet below 3000 characters.");
  const map = new Map();
  let rest = text.trim();
  while (rest) {
    const match = /^(body|h1:hover|h1|main)\s*\{([^{}]*)\}/.exec(rest);
    if (!match)
      throw Error(
        "Check selectors and braces. Use body, h1, h1:hover or main.",
      );
    rest = rest.slice(match[0].length).trim();
    for (const pair of match[2].split(";").filter((p) => p.trim())) {
      const [key, value, extra] = pair.split(":").map((s) => s.trim());
      const spec = styles.find(([s, p]) => s === match[1] && p === key);
      if (!spec || extra !== undefined || !spec[4].test(value))
        throw Error(spec?.[3] || "Check property spelling and selector.");
      map.set(key, value);
    }
  }
  for (const [, key, , guide] of styles.slice(0, k + 1))
    if (!map.has(key)) throw Error(guide);
  if (
    k >= 1 &&
    (luminance(map.get("background-color")) + 0.05) /
      (luminance(map.get("color")) + 0.05) <
      4.5
  )
    throw Error(
      "Choose darker ink or a lighter background to reach 4.5:1 contrast.",
    );
  const css = styles
    .filter(([, key]) => map.has(key))
    .map(
      ([s, p]) =>
        (s === "h1:hover" ? "h1:hover,h1:focus" : s) +
        "{" +
        p +
        ":" +
        map.get(p) +
        "}",
    )
    .join("");
  return [
    '<h1 tabindex="0">Orbit Club</h1><main><p>Planets</p><p>Comets</p><p>Stars</p></main>',
    css +
      "@keyframes pulse{50%{transform:translateY(5px)}}" +
      (document.body.classList.contains("reduced")
        ? "h1{animation:none!important;transform:none!important}"
        : "@media(prefers-reduced-motion:reduce){h1{animation:none!important;transform:none!important}}"),
    "",
  ];
}
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
export function design(html, k, editor) {
  const example = html
    ? page(k)
    : styles
        .slice(0, k)
        .map(([s, p, v]) => s + " { " + p + ": " + v + "; }")
        .join("\n");
  const goal = html ? parts[k]?.[1] : styles[k]?.[3];
  const task = html ? parts[k]?.[2] : styles[k]?.slice(0, 3).join(" • ");
  const final = html
    ? "Create a fan site with a header, introduction, two lists, captioned figure, journal with date and navigation, topic section, visitor quote and credits."
    : "Build a high-contrast portfolio theme with type, padding, border, aligned title, wrapping grid, responsive heading, hover and pulse animation.";
  return {
    guide:
      (goal || final) +
      " Keep earlier features. Save the HTML file and open it in any current browser.",
    hint: task
      ? escape(task)
      : "Review the prior steps. Each check points to the next missing feature.",
    play: (ctx) =>
      editor([k === 11 ? "" : example], (text) =>
        (html ? validPage : theme)(text, k),
      )({ ...ctx, i: 0 }),
  };
}
