// Make a five second clip and save it. Costs up to 1.50 dollars and takes a few minutes.
import { writeFile } from "node:fs/promises";
import { Corent } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);

// The call waits for the finished clip.
const video = await client.videos.generate("aerial shot over a pine forest at sunrise, slow and steady", {
  durationS: 5,
  aspectRatio: "16:9",
  maxCostCents: 150,
});
await writeFile("forest.mp4", (await fetch(video.url)).body);
console.log(`Saved forest.mp4, ${video.durationS} seconds. It cost ${video.costCents} cents.`);
