"""Make a picture and save it. Costs up to 20 cents."""
import os
import urllib.request

from corent import Corent

client = Corent(os.environ["CORENT_API_KEY"])

image = client.images.generate(
    "a lighthouse at dusk, film photo",
    aspect_ratio="16:9",
    max_cost_cents=20,  # refused if nothing can do it for this
)
urllib.request.urlretrieve(image.url, "lighthouse.png")
print(f"Saved lighthouse.png. It cost {image.cost_cents} cents.")
