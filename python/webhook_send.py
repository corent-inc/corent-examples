"""Start a clip and get called back when it is done. Costs up to 1.50 dollars.

    CORENT_WEBHOOK_SECRET="the same secret" python webhook_send.py https://your-site.com/corent
"""
import os
import sys

from corent import Corent

client = Corent(os.environ["CORENT_API_KEY"])

job = client.videos.generate(
    "aerial shot over a pine forest at sunrise",
    duration_s=5,
    max_cost_cents=150,
    webhook_url=sys.argv[1],
    webhook_secret=os.environ["CORENT_WEBHOOK_SECRET"],  # without it the call back is not signed
)
print(f"Started {job.id}. You can close this now: {sys.argv[1]} gets the result.")
