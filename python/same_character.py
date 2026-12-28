"""Make a character once, then put them in two new scenes. Costs up to 4.20 dollars.

Photos of real people are refused as references. A character made with Corent is not.
"""
import os
import urllib.request

from corent import Corent

client = Corent(os.environ["CORENT_API_KEY"])

sailor = client.images.generate(
    "a young sailor in a yellow raincoat, full body, plain grey background",
    aspect_ratio="3:4",
    max_cost_cents=20,
)

scenes = [
    "@Image 1 pushes a rowing boat off a misty shore, wide shot",
    "@Image 1 lights a lantern in a small cabin and smiles, close up",
]
for number, scene in enumerate(scenes, start=1):
    clip = client.videos.generate(
        scene,
        model="corent-seedance-2.5",  # takes pictures as references
        reference_image_urls=[sailor.url],
        aspect_ratio="16:9",
        duration_s=5,
        max_cost_cents=200,
    )
    urllib.request.urlretrieve(clip.url, f"scene-{number}.mp4")
    print(f"Saved scene-{number}.mp4. It cost {clip.cost_cents} cents.")
