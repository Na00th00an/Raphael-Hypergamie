import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "visiteurs", consistency: "strong" });

  if (req.method === "POST") {
    const d = await req.json().catch(() => null);
    const prenom = String(d?.prenom ?? "").trim();
    const message = String(d?.message ?? "").trim();
    if (!prenom || prenom.length > 20 || !message || message.length > 100)
      return new Response("Message invalide", { status: 400 });
    const id = `${Date.now()}-${crypto.randomUUID()}`;
    await store.setJSON(id, { id, prenom, message });
    return Response.json({ ok: true });
  }

  if (req.method === "DELETE") {
    const cle = process.env.ADMIN_KEY;
    if (!cle || req.headers.get("x-admin") !== cle)
      return new Response("Refusé", { status: 403 });
    await store.delete(new URL(req.url).searchParams.get("id") ?? "");
    return Response.json({ ok: true });
  }

  const { blobs } = await store.list();
  const cles = blobs.map(b => b.key).sort().reverse().slice(0, 100);
  const messages = await Promise.all(cles.map(k => store.get(k, { type: "json" })));
  return Response.json({ total: blobs.length, messages: messages.filter(Boolean) });
};

export const config = {
  path: "/api/messages",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] }
};