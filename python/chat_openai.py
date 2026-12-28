"""Chat through the OpenAI client. Costs up to 10 cents."""
import os

from openai import OpenAI

client = OpenAI(base_url="https://api.corent.tech/v1", api_key=os.environ["CORENT_API_KEY"])

stream = client.chat.completions.create(
    model="corent",  # Corent picks. Or name one, such as corent-claude-sonnet-5
    messages=[{"role": "user", "content": "Name three uses for a paperclip."}],
    max_tokens=300,  # the price limit is worked out on this
    stream=True,
    extra_body={"max_cost_cents": 10},
)
cost = None
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
    receipt = getattr(chunk, "corent", None)  # comes with the last chunk
    if receipt:
        cost = receipt["cost_cents"]
print(f"\n\nIt cost {cost} cents.")
