# Contributing

Bug reports, fixes and small improvements to the Corent examples are welcome.

- **Something is broken:** open an issue with the version, what you ran, and what happened. Remove your API key first.
- **A bigger change:** open an issue before you write it, so we can agree on the shape.
- **Your account, a charge or a job:** email [support@corent.tech](mailto:support@corent.tech) instead. Issues are public.
- **A security problem:** follow [SECURITY.md](SECURITY.md).

## Set up

You need Node 20 and Python 3.10 or newer.

```bash
npm ci
pip install -r python/requirements.txt
npm test
```

The tests run every example in both languages against a strict stand-in for the API. They need no key, spend nothing and cannot reach the real service.

An example is one file that does one thing. It uses the official kit, reads the key from `CORENT_API_KEY`, and has a price limit on every paid call. Add it in both languages, to the table in the README and to the list in `test/run.mjs`.

`test/openapi.json` is a copy of the file in [corent-inc/docs](https://github.com/corent-inc/docs).

By sending a change you agree that it is licensed under the license in this repository.
