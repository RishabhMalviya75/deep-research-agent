import graph from "./graph.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

// Run the agent on one question and return the final reply text.
export async function runAgent(query) {
  const result = await graph.invoke({
    messages: [
      new SystemMessage("You are a helpful assistant."),
      new HumanMessage(query),
    ],
  });

  const lastMessage = result.messages[result.messages.length - 1];
  return Array.isArray(lastMessage.content)
    ? lastMessage.content
        .map((part) => (typeof part === "string" ? part : part.text || ""))
        .join("")
    : lastMessage.content;
}
