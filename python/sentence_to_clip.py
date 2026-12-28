"""One sentence to a picture to a moving clip. Costs up to 1.70 dollars.

    python sentence_to_clip.py "a paper boat on a rainy street"

You see the picture first and decide whether to pay for the clip.
"""
import os
import sys
import urllib.request

from corent import Corent

client = Corent(os.environ["CORENT_API_KEY"])
sentence = sys.argv[1] if len(sys.argv) > 1 else "a paper boat floating down a rainy street, close up"

picture = client.images.generate(sentence, aspect_ratio="9:16", max_cost_cents=20)
print(f"The picture cost {picture.cost_cents} cents: {picture.url}")

if input("Make it move for up to 150 cents? [y/N] ").strip().lower() != "y":
    sys.exit("Stopped. Only the picture was paid for.")

# The clip starts from the picture and keeps its shape, so no aspect_ratio here.
clip = client.videos.generate(
    f"{sentence}. Gentle natural motion, slow push in",
    image_url=picture.url,
    duration_s=5,
    max_cost_cents=150,
)
urllib.request.urlretrieve(clip.url, "clip.mp4")
print(f"Saved clip.mp4. Together they cost {picture.cost_cents + clip.cost_cents} cents.")
