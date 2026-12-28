"""Make a five second clip and save it. Costs up to 1.50 dollars and takes a few minutes."""
import os
import urllib.request

from corent import Corent

client = Corent(os.environ["CORENT_API_KEY"])

# The call waits for the finished clip.
video = client.videos.generate(
    "aerial shot over a pine forest at sunrise, slow and steady",
    duration_s=5,
    aspect_ratio="16:9",
    max_cost_cents=150,
)
urllib.request.urlretrieve(video.url, "forest.mp4")
print(f"Saved forest.mp4, {video.duration_s} seconds. It cost {video.cost_cents} cents.")
