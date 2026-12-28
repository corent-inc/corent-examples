// See a price before you pay, and what happens when a limit is too low. Costs nothing.
import { Corent, InvalidRequestError } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);

console.log("The five cheapest live video models:");
const live = (await client.models()).filter((m) => m.kind === "video" && m.status === "live" && m.price_cents);
for (const m of live.sort((a, b) => a.price_cents - b.price_cents).slice(0, 5)) {
  console.log(`  ${m.model}: ${m.price_cents} cents ${m.price_unit}`);
}

// Nothing makes a video for one cent, so this is refused before anything runs.
try {
  await client.videos.generate("a drone shot over a city at night", { durationS: 5, maxCostCents: 1 });
} catch (error) {
  if (!(error instanceof InvalidRequestError)) throw error;
  console.log(`\nRefused, nothing charged: ${error.message}`);
}

const balance = await client.balance();
console.log(`\nYou can spend ${balance.availableCents} cents.`);
