import { createHmac, randomUUID } from "node:crypto";

const response = (status: number) =>
  Response.json({ accepted: status === 202 }, { status, headers: { "Cache-Control": "no-store" } });

export async function subscribe(request: Request, ip: string) {
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return response(403);
  if (Number(request.headers.get("content-length")) > 2048) return response(413);
  const reader = request.body?.getReader();
  if (!reader) return response(400);
  let raw = "";
  const decoder = new TextDecoder();
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    if (chunk.value.length > 2048 || (raw += decoder.decode(chunk.value, { stream: true })).length > 2048) {
      await reader.cancel();
      return response(413);
    }
  }
  let form;
  try { form = JSON.parse(raw + decoder.decode()); } catch { return response(400); }
  if (form?.company) return response(202);
  const recipient = typeof form?.email === "string" ? form.email.trim().toLowerCase() : "";
  if (form?.consent !== true || recipient.length > 254 || recipient.includes("..") ||
      !/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(recipient)) return response(400);

  const key = process.env.ADS_WEBHOOK_SIGNING_SECRET?.trim();
  if (!key) return response(503);
  const mac = (value: string) => createHmac("sha256", key).update(value).digest("hex");
  const payload = JSON.stringify({ id: randomUUID(), ts: Date.now(), recipient,
    fingerprint: mac("guide-request/v1:" + ip), consent: "homepage-guide-v1" });
  try {
    const result = await fetch("https://n8n.senna-automation.com/webhook/senna/guide", {
      method: "POST", signal: AbortSignal.timeout(9000), redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload, signature: mac("senna-guide/v1\n" + payload) }),
    });
    if (result.ok) {
      const { status } = await result.json();
      if (status === 202 || status === 429) return response(status);
    }
  } catch { /* Keep the address and upstream error out of logs. */ }
  return response(503);
}
