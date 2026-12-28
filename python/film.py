"""One sentence to a finished film with characters and sound.

The plan is free. Making it costs dollars and takes 15 to 30 minutes, so this
shows you the script and the price and asks first.
"""
import os
import sys
import urllib.request

from corent import Corent

client = Corent(os.environ["CORENT_API_KEY"])
brief = sys.argv[1] if len(sys.argv) > 1 else "a baker finds a treasure map in a bag of flour"

plan = client.films.plan(brief, duration_s=20)
print(f"{plan.title}\n")
for number, scene in enumerate(plan.scenes, start=1):
    print(f"{number}. {scene.action}")
print(f"\nMaking it costs up to {plan.estimated_cost_cents} cents.")

if input("Make it? [y/N] ").strip().lower() != "y":
    sys.exit("Stopped. Nothing was charged.")

started = client.films.create(plan_id=plan.plan_id, max_cost_cents=plan.estimated_cost_cents)
print(f"Making film {started.film_id}. This takes a while.")
film = client.films.wait(started.film_id)
urllib.request.urlretrieve(film.video_url, "film.mp4")
print(f"Saved film.mp4. It cost {film.cost_cents} cents.")
