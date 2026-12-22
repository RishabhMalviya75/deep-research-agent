import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import llm from "./config/llm.js";

const llmRes = async (state) => {
  const response = await llm.invoke(state.messages);
  return { messages: [response] };
};

const graph = new StateGraph(MessagesAnnotation)
  .addNode("llm", llmRes)
  .addEdge("__start__", "llm")
  .addEdge("llm", "__end__")
  .compile();

export default graph;