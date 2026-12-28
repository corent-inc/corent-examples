# Corent examples

Small programs to copy and run with [Corent](https://corent.tech), one API for every AI model: 1000+ models from 50+ labs for image, video, voice and text, on one key.

Each one is a single file, does one thing, and puts a price limit on every call that costs money.

| | Python | JavaScript | Costs up to |
|---|---|---|---|
| Make a picture | [image.py](python/image.py) | [image.mjs](javascript/image.mjs) | 20 cents |
| Make a clip | [video.py](python/video.py) | [video.mjs](javascript/video.mjs) | $1.50 |
| One sentence to a picture to a clip | [sentence_to_clip.py](python/sentence_to_clip.py) | [sentence-to-clip.mjs](javascript/sentence-to-clip.mjs) | $1.70 |
| The same character in two scenes | [same_character.py](python/same_character.py) | [same-character.mjs](javascript/same-character.mjs) | $4.20 |
| One sentence to a film | [film.py](python/film.py) | [film.mjs](javascript/film.mjs) | Shown before you say yes |
| Chat through the OpenAI client | [chat_openai.py](python/chat_openai.py) | [chat-openai.mjs](javascript/chat-openai.mjs) | 10 cents |
| See prices, and what a limit does | [price_limit.py](python/price_limit.py) | [price-limit.mjs](javascript/price-limit.mjs) | Free |
| Get called back when a clip is done | [webhook_server.py](python/webhook_server.py), [webhook_send.py](python/webhook_send.py) | [webhook-server.mjs](javascript/webhook-server.mjs), [webhook-send.mjs](javascript/webhook-send.mjs) | $1.50 |

## Run one

Create a key at [corent.tech/dashboard/api-keys](https://corent.tech/dashboard/api-keys) and keep it on your own computer or server:

```bash
git clone https://github.com/corent-inc/corent-examples
cd corent-examples
export CORENT_API_KEY="co_live_..."
```

Python 3.10 or newer:

```bash
pip install -r python/requirements.txt
python python/image.py
```

Node 20 or newer:

```bash
npm install
node javascript/image.mjs
```

Start with `price_limit`. It is free, lists live prices, and shows how a request is refused when its limit is too low.

## Try the webhook on your own computer

Corent needs an https address it can reach. A tunnel gives you one:

```bash
export CORENT_WEBHOOK_SECRET="$(openssl rand -hex 32)"
python python/webhook_server.py
```

Point your tunnel at port 8787, then in a second terminal, with the same `CORENT_API_KEY` and `CORENT_WEBHOOK_SECRET`:

```bash
python python/webhook_send.py https://your-tunnel-address
```

## The price limit

`max_cost_cents` in Python and `maxCostCents` in JavaScript is the most one call may cost. If nothing can do the job for that, the call is refused before anything runs. The exact charge comes back with every result. Current prices: [corent.tech/pricing](https://corent.tech/pricing).

## More

- The kits: [corent-python](https://github.com/corent-inc/corent-python) and [corent-js](https://github.com/corent-inc/corent-js)
- [Guides and OpenAPI file](https://github.com/corent-inc/docs)
- [Skills for coding agents](https://github.com/corent-inc/skills)

`npm test` runs every example against a stand-in for the API, so it needs no key and costs nothing.

MIT licensed. See [LICENSE](LICENSE).
