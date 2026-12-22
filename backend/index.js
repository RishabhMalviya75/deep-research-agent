import "dotenv/config";
import express from "express";
import graph from "./graph.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/health", (req, res) => {
  return res.json({ message: "Healthy" });
});

app.post("/chat", async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== "string") {
      return res.status(400).json({ error: 'Please provide a valid "query" string.' });
    }

    const result = await graph.invoke({
      messages: [
        new SystemMessage("You are a helpful assistant."),
        new HumanMessage(query),
      ],
    });

    const lastMessage = result.messages[result.messages.length - 1];
    const reply = Array.isArray(lastMessage.content)
      ? lastMessage.content
          .map((part) => (typeof part === "string" ? part : part.text || ""))
          .join("")
      : lastMessage.content;
    return res.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({ error: error.message || "Internal Server Error" });
  }
});

app.listen(PORT, () => {
  console.log("Server started at", PORT);
});