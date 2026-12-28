// Make a character once, then put them in two new scenes. Costs up to 4.20 dollars.
//
// Photos of real people are refused as references. A character made with Corent is not.
import { writeFile } from "node:fs/promises";
import { Corent } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);

const sailor = await client.images.generate("a young sailor in a yellow raincoat, full body, plain grey background", {
  aspectRatio: "3:4",
  maxCostCents: 20,
});

const scenes = [
  "@Image 1 pushes a rowing boat off a misty shore, wide shot",
  "@Image 1 lights a lantern in a small cabin and smiles, close up",
];
for (const [index, scene] of scenes.entries()) {
  const clip = await client.videos.generate(scene, {
    model: "corent-seedance-2.5", // takes pictures as references
    referenceImageUrls: [sailor.url],
    aspectRatio: "16:9",
    durationS: 5,
    maxCostCents: 200,
  });
  await writeFile(`scene-${index + 1}.mp4`, (await fetch(clip.url)).body);
  console.log(`Saved scene-${index + 1}.mp4. It cost ${clip.costCents} cents.`);
}
