(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const text = (id, value) => {
    const el = $(id);
    if (el) el.textContent = value ?? "";
  };
  const safeUrl = (url, hosts) => {
    try {
      const u = new URL(url);
      return u.protocol === "https:" &&
        hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h))
        ? u.href
        : null;
    } catch {
      return null;
    }
  };
  const link = (id, title, url, hosts) => {
    text(id, title);
    const href = safeUrl(url, hosts);
    if ($(id)) {
      if (href) $(id).href = href;
      else $(id).removeAttribute("href");
    }
  };
  const placeholder = new Map();
  ["film-art", "album-art"].forEach((id) => {
    if ($(id)) placeholder.set(id, $(id).innerHTML);
  });
  const art = (id, url, hosts) => {
    const el = $(id);
    if (!el) return;
    const src = safeUrl(url, hosts);
    if (el.dataset.source === String(src)) return;
    el.dataset.source = String(src);
    el.innerHTML = placeholder.get(id) || "";
    if (!src) return;
    const img = new Image();
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      if (el.dataset.source === String(src)) el.replaceChildren(img);
    };
    img.src = src;
  };
  const date = (s) => {
    if (!s) return "";
    const d = new Date(s.length === 10 ? s + "T00:00:00Z" : s);
    return Number.isNaN(+d)
      ? ""
      : d.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        });
  };
  const stamp = (x) =>
    x ? "Synced " + date(x) : "Awaiting first successful refresh";
  const status = (x, label) =>
    x.status === "error"
      ? label +
        " unavailable · " +
        (x.updatedAt
          ? "last successful sync " + date(x.updatedAt)
          : x.title
            ? "showing archived review"
            : "no live data yet")
      : x.status === "no_recent_review"
        ? "No newer written review in the feed · showing previous review"
        : x.status === "snapshot"
          ? "Archived review · awaiting live refresh"
          : stamp(x.updatedAt);
  const musicHosts = ["listenbrainz.org", "open.spotify.com"];
  function render(data) {
    const f = data.film || {},
      m = data.music || {};
    if (f.title) {
      link("film-title", f.title, f.url, ["letterboxd.com"]);
      text(
        "film-meta",
        [f.year, f.watched ? "Watched " + date(f.watched) : ""]
          .filter(Boolean)
          .join(" · "),
      );
      text("film-review", f.review);
      text(
        "film-rating",
        typeof f.rating === "number"
          ? "★".repeat(Math.floor(Math.max(0, Math.min(5, f.rating)))) +
              (f.rating % 1 === 0.5 ? "½" : "") +
              "  " +
              f.rating +
              "/5"
          : "",
      );
      art("film-art", f.poster, ["ltrbxd.com", "letterboxd.com", "tmdb.org"]);
    } else {
      link(
        "film-title",
        "From my film diary",
        "https://letterboxd.com/musicbesanity/",
        ["letterboxd.com"],
      );
      text("film-meta", "");
      text("film-rating", "");
      text(
        "film-review",
        f.status === "empty"
          ? "No written reviews in the public feed yet."
          : "My latest review will appear after a successful feed refresh.",
      );
      art("film-art", null, []);
    }
    text("film-status", status(f, "Film feed"));
    if (m.album) {
      link("album-title", m.album.name, m.album.url, musicHosts);
      text(
        "album-meta",
        m.album.artist + " · " + m.album.plays + " recorded listens",
      );
      art("album-art", m.album.image, ["coverartarchive.org", "archive.org"]);
    } else {
      link(
        "album-title",
        "On repeat",
        "https://listenbrainz.org/user/musicbesanity/",
        musicHosts,
      );
      text(
        "album-meta",
        m.status === "ok"
          ? "No album metadata recorded in the last seven days."
          : "Waiting for public listens from ListenBrainz.",
      );
      art("album-art", null, []);
    }
    if ($("top-track")) $("top-track").hidden = !m.track;
    if (m.track) {
      link("track-title", m.track.name, m.track.url, musicHosts);
      text("track-meta", m.track.artist);
      text("track-count", m.track.plays + " listens");
    }
    if ($("recent-track")) $("recent-track").hidden = !m.recent;
    if (m.recent) {
      link("recent-title", m.recent.name, m.recent.url, musicHosts);
      text("recent-meta", m.recent.artist);
    }
    text("music-status", status(m, "Music feed"));
  }
  let refreshing = false;
  async function refresh() {
    if (refreshing) return;
    refreshing = true;
    try {
      const r = await fetch("data/activity.json", { cache: "no-store" });
      if (!r.ok) throw Error("Feed unavailable");
      render(await r.json());
    } catch {
      text("film-status", "Activity unavailable · visit Letterboxd");
      text("music-status", "Activity unavailable · visit ListenBrainz");
    } finally {
      refreshing = false;
    }
  }
  refresh();
  setInterval(
    () => {
      if (!document.hidden) refresh();
    },
    15 * 60 * 1000,
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
})();
