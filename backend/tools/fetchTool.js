import { tool } from "@langchain/core/tools";
import { z } from "zod";
import ateve from "../config/ateve.js";

const fetchTool = tool(
    async ({ url }) => {
        const response = await ateve.fetch(url);
        console.log(response);
        return JSON.stringify(response);
    },
    {
        name: "fetch_url",
        description: "A tool that can be used to fetch the content of a web page. Input should be a URL string.",
        schema: z.object({
            url: z.string().describe("web page URL"),
        })
    }
);

export default fetchTool;
