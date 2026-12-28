// Chat through the OpenAI client. Costs up to 10 cents.
import OpenAI from "openai";

const client = new OpenAI({ baseURL: "https://api.corent.tech/v1", apiKey: process.env.CORENT_API_KEY });

const stream = await client.chat.completions.create({
  model: "corent", // Corent picks. Or name one, such as corent-claude-sonnet-5
  messages: [{ role: "user", content: "Name three uses for a paperclip." }],
  max_tokens: 300, // the price limit is worked out on this
  max_cost_cents: 10,
  stream: true,
});
let cost;
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
  cost = chunk.corent?.cost_cents ?? cost; // comes with the last chunk
}
console.log(`\n\nIt cost ${cost} cents.`);
