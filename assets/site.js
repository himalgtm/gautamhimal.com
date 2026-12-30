const root = document.documentElement;
const theme = document.querySelector("#theme-toggle");
const media = matchMedia("(prefers-color-scheme: dark)");
let preference = null;
try {
  preference = localStorage.getItem("data-color-mode");
} catch (e) {}
function applyTheme(mode) {
  root.dataset.colorMode = mode;
  theme.setAttribute(
    "aria-label",
    mode === "dark" ? "Switch to light mode" : "Switch to dark mode",
  );
  document.querySelector("meta[name=theme-color]").content =
    mode === "dark" ? "#121a17" : "#f7f6f0";
}
applyTheme(root.dataset.colorMode);
theme.addEventListener("click", () => {
  preference = root.dataset.colorMode === "dark" ? "light" : "dark";
  applyTheme(preference);
  try {
    localStorage.setItem("data-color-mode", preference);
  } catch (e) {}
});
media.addEventListener("change", (e) => {
  if (preference !== "light" && preference !== "dark")
    applyTheme(e.matches ? "dark" : "light");
});
const menu = document.querySelector("#menu-toggle"),
  nav = document.querySelector("#mobile-nav");
function closeMenu() {
  nav.hidden = true;
  menu.setAttribute("aria-expanded", "false");
  menu.setAttribute("aria-label", "Open menu");
}
menu.addEventListener("click", () => {
  if (!nav.hidden) closeMenu();
  else {
    nav.hidden = false;
    menu.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-label", "Close menu");
  }
});
nav
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});
let lastTrigger;
document.querySelectorAll("[data-open]").forEach((button) =>
  button.addEventListener("click", () => {
    const d = document.getElementById(button.dataset.open);
    if (!d || d.open) return;
    lastTrigger = button;
    d.showModal();
    root.style.overflow = "hidden";
  }),
);
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelector(".close-dialog").addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      d.close();
  });
  d.addEventListener("close", () => {
    root.style.overflow = "";
    lastTrigger?.focus({ preventScroll: true });
  });
});
const photo = document.querySelector(".profile-photo");
if (photo) {
  const showPhoto = () => {
    if (photo.naturalWidth) {
      photo.hidden = false;
      photo.previousElementSibling.hidden = true;
    }
  };
  photo.addEventListener("load", showPhoto);
  photo.addEventListener("error", () => {
    photo.hidden = true;
    photo.previousElementSibling.hidden = false;
  });
  if (photo.complete) showPhoto();
}
document.getElementById("yr").textContent = new Date().getFullYear();

// Share the production URL, even when the article is opened from a preview.
const copy = document.querySelector("[data-copy-link]");
if (copy) {
  const url = document.querySelector("link[rel=canonical]").href;
  let reset;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = "Copied!";
      clearTimeout(reset);
      reset = setTimeout(() => {
        copy.textContent = "Copy link";
      }, 1900);
    } catch {
      window.prompt("Copy this link", url);
    }
  });
  const share = document.querySelector("[data-share]");
  if (navigator.share && share) {
    share.hidden = false;
    share.addEventListener("click", async () => {
      try {
        await navigator.share({ title: document.title, url });
      } catch (e) {
        if (e.name !== "AbortError") window.prompt("Share this link", url);
      }
    });
  }
}
