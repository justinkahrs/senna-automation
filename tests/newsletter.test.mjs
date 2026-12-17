import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { subscribe } from "../src/server/routes/newsletter.ts";

test("only explicit, same-origin requests are signed and forwarded", async (t) => {
  const form = { email: "Guide@Example.invalid", consent: true };
  const send = (body, origin = "https://www.senna-automation.com") =>
    subscribe(new Request("https://www.senna-automation.com/api/newsletter", {
      method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
    }), "192.0.2.1");
  const previous = process.env.ADS_WEBHOOK_SIGNING_SECRET;
  process.env.ADS_WEBHOOK_SIGNING_SECRET = "fixture";
  t.after(() => {
    if (previous === undefined) delete process.env.ADS_WEBHOOK_SIGNING_SECRET;
    else process.env.ADS_WEBHOOK_SIGNING_SECRET = previous;
  });
  let status = 202;
  const upstream = t.mock.method(globalThis, "fetch", async (_, { body }) => {
    const { payload, signature } = JSON.parse(body);
    assert.equal(JSON.parse(payload).recipient, "guide@example.invalid");
    assert.equal(payload.includes("192.0.2.1"), false);
    assert.equal(signature, createHmac("sha256", "fixture").update("senna-guide/v1\n" + payload).digest("hex"));
    return Response.json({ status });
  });
  assert.equal((await send(form, "https://example.invalid")).status, 403);
  assert.equal((await send({ ...form, consent: false })).status, 400);
  assert.equal((await send({ ...form, company: "bot" })).status, 202);
  assert.equal((await send({ ...form, email: "x".repeat(3000) })).status, 413);
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal((await send(form)).status, 202);
  status = 429;
  assert.equal((await send(form)).status, 429);
  status = 403;
  assert.equal((await send(form)).status, 503);
});
