## Music and film activity

The workflow runs on pushes to main, manual dispatch and a two-hour schedule. It reads public ListenBrainz activity and the Letterboxd RSS feed for musicbesanity and caches the last results. The included data/activity.json starts with pending status. If you already have a newer copy of that file, keep it. Check the Refresh public activity log in Actions for each provider’s result.

For a local refresh with internet access, run `python scripts/update_activity.py`. Run `python -m unittest discover -s scripts` for the offline tests. The site uses the local JSON, so a provider outage does not prevent readers from opening the articles.
