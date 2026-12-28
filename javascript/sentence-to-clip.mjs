// One sentence to a picture to a moving clip. Costs up to 1.70 dollars.
//
//   node sentence-to-clip.mjs "a paper boat on a rainy street"
//
// You see the picture first and decide whether to pay for the clip.
import { writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { Corent } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);
const sentence = process.argv[2] ?? "a paper boat floating down a rainy street, close up";

const picture = await client.images.generate(sentence, { aspectRatio: "9:16", maxCostCents: 20 });
console.log(`The picture cost ${picture.costCents} cents: ${picture.url}`);

const ask = createInterface({ input: process.stdin, output: process.stdout });
const answer = await ask.question("Make it move for up to 150 cents? [y/N] ");
ask.close();
if (answer.trim().toLowerCase() !== "y") {
  console.log("Stopped. Only the picture was paid for.");
  process.exit();
}

// The clip starts from the picture and keeps its shape, so no aspectRatio here.
const clip = await client.videos.generate(`${sentence}. Gentle natural motion, slow push in`, {
  imageUrl: picture.url,
  durationS: 5,
  maxCostCents: 150,
});
await writeFile("clip.mp4", (await fetch(clip.url)).body);
console.log(`Saved clip.mp4. Together they cost ${picture.costCents + clip.costCents} cents.`);
