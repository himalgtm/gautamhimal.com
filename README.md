# Himal Gautam · gautamhimal.com

This is a static GitHub Pages site. The homepage features AccessAtlas and UrbanShade first, followed by the tree-crown research and earlier projects. Each map has links to the live app, source code and article.

## Preview on Windows

Extract the ZIP. In PowerShell, open the folder containing index.html, then run

```powershell
python -m http.server 8000
```

Visit http://localhost:8000/ and http://localhost:8000/blog/. Use Ctrl+C to stop the server. Opening the HTML files directly will skip some features.

## Publish from your existing repository

1. Check `git status` and save any local edits before merging the extracted files. Preserve the repository’s .git folder and any newer changes. Include the hidden .github/workflows/pages.yml file so the blog is deployed.
2. In GitHub, open Settings → Pages. Confirm that GitHub Actions is the source and gautamhimal.com is the custom domain. Leave working DNS settings in place.
3. Preview the merged site locally. Review the changes before committing. From the repository root on main, run

```powershell
git add index.html assets blog data scripts .github/workflows/pages.yml README.md CNAME robots.txt sitemap.xml
git diff --cached --stat
git commit -m "Feature AccessAtlas and UrbanShade, add local blog and refresh resume"
git push origin main
```

4. Check the deployment in Actions, then open https://gautamhimal.com/blog/ and test the résumé download on the homepage.

## Files to edit

- `index.html` contains the projects, dialogs, homepage blog list and profile.
- `blog/index.html` lists the articles. Each subfolder contains one complete post. Update both lists and sitemap.xml when adding a new post.
- `assets/blog/` contains the 12 project screenshots and the Python example linked from UrbanShade.
- `assets/portfolio.css`, `assets/journal.css` and `assets/site.js` control the shared layout, appearance and interactions.
- `assets/himal_s_resume.pdf` is the downloadable résumé. Compile the separate LaTeX source with XeLaTeX and replace this PDF when updating it. The supplied PDF uses Lato and Latin Modern Roman.

## Music and film activity

The workflow runs on pushes to main, manual dispatch and a two-hour schedule. It reads public ListenBrainz activity and the Letterboxd RSS feed for musicbesanity and caches the last results. The included data/activity.json starts with pending status. If you already have a newer copy of that file, keep it. Check the Refresh public activity log in Actions for each provider’s result.

For a local refresh with internet access, run `python scripts/update_activity.py`. Run `python -m unittest discover -s scripts` for the offline tests. The site uses the local JSON, so a provider outage does not prevent readers from opening the articles.
