"""See a price before you pay, and what happens when a limit is too low. Costs nothing."""
import os

from corent import Corent, InvalidRequestError

client = Corent(os.environ["CORENT_API_KEY"])

print("The five cheapest live video models:")
live = [m for m in client.models() if m["kind"] == "video" and m["status"] == "live" and m["price_cents"]]
for m in sorted(live, key=lambda m: m["price_cents"])[:5]:
    print(f"  {m['model']}: {m['price_cents']} cents {m['price_unit']}")

# Nothing makes a video for one cent, so this is refused before anything runs.
try:
    client.videos.generate("a drone shot over a city at night", duration_s=5, max_cost_cents=1)
except InvalidRequestError as refused:
    print(f"\nRefused, nothing charged: {refused}")

balance = client.balance()
print(f"\nYou can spend {balance.available_cents} cents.")
