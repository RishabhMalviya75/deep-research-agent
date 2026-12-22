import { tool } from "@langchain/core/tools";
import { z } from "zod";
import ateve from "../config/ateve.js";

const websearchTool = tool(
    async ({ query }) => {
        const response = await ateve.search({
            query,
            "maxResults": 10,
            "safeSearch": true
        })
        console.log(response);
        return JSON.stringify(response);

    },
    {
        name: "web_search",
        description: "A tool that can be used to search the web for information. Input should be a search query string.",
        schema: z.object({
            query: z.string().describe("web search query"),
        })
    }
);

export default websearchTool;
