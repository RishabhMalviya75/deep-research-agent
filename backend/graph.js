import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import llm from "./config/llm.js";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import websearchTool from "./tools/websearchTool.js";
import fetchTool from "./tools/fetchTool.js";

const tools = [websearchTool, fetchTool];
const llmwithTools = llm.bindTools(tools);

const llmRes = async (state) => {
  const response = await llmwithTools.invoke(state.messages);
  return { messages: [response] };
};
const toolNode = new ToolNode(tools);

const shouldContinue = async (state) => {
  const lastMessage = state.messages[state.messages.length - 1];
  if (!lastMessage.tool_calls?.length) {
    return END; // No tool calls: end the graph
  }
  return "toolNode"; // Tool calls: run the tools
};


const graph = new StateGraph(MessagesAnnotation)
  .addNode("llm", llmRes)
  .addNode("toolNode", toolNode)
  .addEdge(START, "llm")
  .addConditionalEdges("llm", shouldContinue)
  .addEdge("toolNode", "llm")
  .compile();

export default graph;
