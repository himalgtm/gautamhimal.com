# gautamhimal.com — final portfolio

Static HTML/CSS/JavaScript portfolio. Based on the refined edition; the résumé, seven project dialogs, experience, writing and skills are preserved. No npm, API keys or paid subscriptions needed. The bundled résumé is unchanged.

## Local preview (Windows PowerShell)

Open this folder in VS Code. From its terminal, run:

```powershell
python scripts/update_activity.py
python -m http.server 8000
```

Open http://localhost:8000. Alternatively use Live Server from index.html. The script writes data/activity.json and logs each source's status. If a provider blocks the request, the website keeps the prior data and marks it stale; a failed source does not erase a successful result from the other source. Stop the server using Ctrl+C. Run the update script again from another terminal whenever you want fresh local data. The browser polls the JSON every 15 minutes while visible; it does not fetch external stats directly.

## Deploy and enable automatic updates

1. Back up your existing repository. Copy the contents of this folder into your existing portfolio repository, including the hidden `.github` folder. Remove old duplicate Pages deploy workflows if present. Do not overwrite unrelated files or your `.git` directory. CNAME is gautamhimal.com.
2. Commit and push to main. In GitHub Settings → Pages, choose GitHub Actions as the source. Set the custom domain to gautamhimal.com and configure DNS for GitHub Pages, then enable HTTPS when available.
3. In Actions, select “Deploy portfolio and refresh cultural diary”, click Run workflow, select main. The workflow refreshes activity and deploys the static output. It also runs on pushes to main and approximately every two hours (GitHub may delay scheduled runs). Scheduled workflows must reside on the default branch and can be disabled after prolonged inactivity on public repositories.
4. Expand the Refresh public activity log. `film: refreshed` and `music: refreshed` indicate successful retrieval. On failure the log contains the provider error and the published page shows an honest status. GitHub Actions uses its activity cache to preserve the last fetched data across builds. The cache may be evicted; the seed data is the fallback.

## Activity

- Letterboxd: https://letterboxd.com/musicbesanity/rss/ — only written reviews in the public RSS window; generated diary-only descriptions are excluded. The prior Lawrence of Arabia review is included as archived data, not a verified latest review. If the feed returns no written review, the site preserves the prior review and states that no newer written review was found. If the feed is blocked or inaccessible (including HTTP 403), try running the local update script. Do not bypass the provider's access restrictions.
- ListenBrainz: https://listenbrainz.org/user/musicbesanity/ — the updater retrieves recorded listens with the public API and calculates a rolling seven-day top album and top track, using artist/name grouping. The latest listen is the latest recorded entry in that window, not live now-playing. Album counts are track listens on that album, not complete album plays. Missing release metadata or cover art can leave the album card incomplete. MusicBrainz / Cover Art Archive artwork is optional. Spotify and ListenBrainz profiles are linked. No Last.fm account or secrets needed. Only public listening summaries are published, not the full listening history. Ensure you are comfortable sharing them publicly.
- See API docs: https://listenbrainz.readthedocs.io/en/latest/users/api/core.html and https://listenbrainz.readthedocs.io/en/latest/users/json.html .

## Figures and profile

- Profile: `assets/profile.png`, a static pixel-art avatar; `assets/favicon.png` is its tab icon. Replace these files with your own images if desired.
- Fig. 01: procedural isometric 3D height-field simulation with a drone and rover on animated paths. This is not an actual terrain survey. It works offline and has a pause button and reduced-motion support.
- Fig. 02: original offline tree-crown schematic with an optional externally hosted, real SAM 2 river segmentation example from the Segment-Geospatial tutorial (https://samgeo.gishub.org/examples/sam2_video/). The example is explicitly attributed and not presented as Himal's research. The external image may be unavailable or static; its animation could not be verified. The schematic remains if it cannot load. For a genuinely animated example from your own research, export a real SAM 2 overlay video, install FFmpeg, and run:

```powershell
python scripts/make_sam2_gif.py "H:\path\to\your_sam2_output.mp4"
```

This writes `assets/sam2.gif` and `data/visuals.json` so the local GIF replaces the schematic/external image. The helper converts real output only, it does not generate model predictions. Reduced-motion mode retains the schematic rather than an animated GIF. You can also supply a still image in the config. Use only footage you have permission to publish.

## Validation

Run `python -m unittest discover -s scripts -p 'test_*.py'`. Tests use synthetic feed fixtures, not actual user listening data. Live network and GitHub deployment must be checked from your computer/repository. No deployment was performed for you.
