import { runAgent } from "../backend/chat.js";

// Vercel serverless function: POST /api/chat with { "query": "..." }
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        body = null;
      }
    }

    const query = body?.query;

    if (!query || typeof query !== "string") {
      return res.status(400).json({ error: 'Please provide a valid "query" string.' });
    }

    const reply = await runAgent(query);
    return res.status(200).json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({ error: error.message || "Internal Server Error" });
  }
}
