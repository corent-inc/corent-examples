// Make a picture and save it. Costs up to 20 cents.
import { writeFile } from "node:fs/promises";
import { Corent } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);

const image = await client.images.generate("a lighthouse at dusk, film photo", {
  aspectRatio: "16:9",
  maxCostCents: 20, // refused if nothing can do it for this
});
await writeFile("lighthouse.png", (await fetch(image.url)).body);
console.log(`Saved lighthouse.png. It cost ${image.costCents} cents.`);
