"use strict";

const fields = {
  begin: ["version"],
  move: ["id", "sequence", "cell"],
  status: ["id"],
};

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "", size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      size += value.byteLength;
      if (size > 1024) {
        await reader.cancel();
        throw new Error("Request exceeds limit");
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

const reply = (data, status) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

function createAttemptHandler(store, { enabled = false } = {}) {
  return async function handle(request) {
    const operation = new URL(request.url).pathname.split("/").at(-1);
    if (!enabled || !Object.hasOwn(fields, operation)) return reply({ ok: false, reason: "unavailable" }, 404);
    if (request.method !== "POST") return reply({ ok: false, reason: "method" }, 405);
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return reply({ ok: false, reason: "content_type" }, 415);
    }
    let input;
    try { input = await readBody(request); } catch { return reply({ ok: false, reason: "invalid_request" }, 400); }
    const expected = fields[operation];
    if (!input || typeof input !== "object" || Array.isArray(input)
      || Object.keys(input).length !== expected.length || expected.some(key => !Object.hasOwn(input, key))) {
      return reply({ ok: false, reason: "invalid_request" }, 400);
    }
    const result = await store[operation](request, ...expected.map(key => input[key]));
    return reply(result, result.ok ? 200 : result.reason === "authentication" ? 401
      : result.reason === "storage_unavailable" ? 503 : 409);
  };
}

module.exports = { createAttemptHandler };
