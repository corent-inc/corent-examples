// One sentence to a finished film with characters and sound.
//
// The plan is free. Making it costs dollars and takes 15 to 30 minutes, so this
// shows you the script and the price and asks first.
import { writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { Corent } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);
const brief = process.argv[2] ?? "a baker finds a treasure map in a bag of flour";

const plan = await client.films.plan(brief, { durationS: 20 });
console.log(`${plan.title}\n`);
for (const [index, scene] of plan.scenes.entries()) console.log(`${index + 1}. ${scene.action}`);
console.log(`\nMaking it costs up to ${plan.estimatedCostCents} cents.`);

const ask = createInterface({ input: process.stdin, output: process.stdout });
const answer = await ask.question("Make it? [y/N] ");
ask.close();
if (answer.trim().toLowerCase() !== "y") {
  console.log("Stopped. Nothing was charged.");
  process.exit();
}

const started = await client.films.create({ planId: plan.planId, maxCostCents: plan.estimatedCostCents });
console.log(`Making film ${started.filmId}. This takes a while.`);
const film = await client.films.wait(started.filmId);
await writeFile("film.mp4", (await fetch(film.videoUrl)).body);
console.log(`Saved film.mp4. It cost ${film.costCents} cents.`);
