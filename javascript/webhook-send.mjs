// Start a clip and get called back when it is done. Costs up to 1.50 dollars.
//
//   CORENT_WEBHOOK_SECRET="the same secret" node webhook-send.mjs https://your-site.com/corent
import { Corent } from "corent-sdk";

const client = new Corent(process.env.CORENT_API_KEY);
const webhookUrl = process.argv[2];
if (!webhookUrl || !process.env.CORENT_WEBHOOK_SECRET) throw new Error("Give an address, and set CORENT_WEBHOOK_SECRET.");

const job = await client.videos.generate("aerial shot over a pine forest at sunrise", {
  durationS: 5,
  maxCostCents: 150,
  webhookUrl,
  webhookSecret: process.env.CORENT_WEBHOOK_SECRET, // without it the call back is not signed
});
console.log(`Started ${job.id}. You can close this now: ${webhookUrl} gets the result.`);
