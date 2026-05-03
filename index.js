import { config } from "dotenv";
config();
import Groq from "groq-sdk";
import readline from "readline/promises";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

async function name() {
  return "Chiranjeev";
}

async function time() {
  return new Date().toLocaleTimeString();
}

let account = 0;

async function getAccountBalance() {
  return account;
}

async function updateAccountBalance(amount) {
  account += amount;
  return account;
}

async function webSearch(query) {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: process.env.TAVILY_API_KEY, query, max_results: 5 }),
  });
  const data = await response.json();
  return data.results?.map(r => `${r.title}: ${r.content}`).join("\n\n") || "No results found";
}

const tools = [
  {
    type: "function",
    function: {
      name: "name",
      description: "Returns the user's name. Use whenever the user asks for their name.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "time",
      description: "Returns the current time. Use whenever the user asks what time it is.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "getAccountBalance",
      description: "Returns the user's account balance.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "updateAccountBalance",
      description: "Updates the user's account balance. Use whenever the user asks to deposit or withdraw money.",
      parameters: {
        type: "object",
        properties: {
          amount: { type: "number", description: "Positive for deposit, negative for withdrawal" },
        },
        required: ["amount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "webSearch",
      description: "Searches the web for current information. Use whenever the user asks about real-world facts, news, or anything requiring up-to-date information.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "The search query" },
        },
        required: ["query"],
      },
    },
  },
];

let messages = [
  {
    role: "system",
    content: "You are a helpful assistant. You have tools: name, time, getAccountBalance, updateAccountBalance, webSearch (searches the internet for current information).",
  },
];

async function complete(withTools = false) {
  return groq.chat.completions.create({
    messages,
    model: "llama-3.3-70b-versatile",
    temperature: 0,
    max_tokens: 512,
    ...(withTools && { tools, tool_choice: "auto" }),
  });
}

async function chat() {
  const response = await complete(true);

  const assistantMessage = response.choices[0].message;
  messages.push(assistantMessage);

  const toolCall = assistantMessage.tool_calls?.[0];

  if (toolCall) {
    const args = JSON.parse(toolCall.function.arguments || "{}");
    let result;

    if (toolCall.function.name === "name") result = await name();
    else if (toolCall.function.name === "time") result = await time();
    else if (toolCall.function.name === "getAccountBalance") result = await getAccountBalance();
    else if (toolCall.function.name === "updateAccountBalance") result = await updateAccountBalance(args.amount);
    else if (toolCall.function.name === "webSearch") result = await webSearch(args.query);

    messages.push({ role: "tool", tool_call_id: toolCall.id, content: result.toString() });

    const finalResponse = await complete();

    const finalMessage = finalResponse.choices[0].message;
    messages.push(finalMessage);
    console.log("Agent:", finalMessage.content);
  } else {
    console.log("Agent:", assistantMessage.content);
  }
}

while (true) {
  const input = await rl.question("You: ");
  if (input.toLowerCase() === "exit") {
    console.log("Goodbye!");
    rl.close();
    break;
  }
  messages.push({ role: "user", content: input });
  await chat();
}
