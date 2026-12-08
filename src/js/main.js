import { initJourneyGallery } from "./journey-gallery.js";
import {
  renderHeader,
  renderFooter,
  renderFloatingActions,
  icons,
} from "./components.js";

document.documentElement.classList.add("js");

document
  .querySelector("#site-header")
  ?.replaceChildren(
    document.createRange().createContextualFragment(renderHeader()),
  );
document
  .querySelector("#site-footer")
  ?.replaceChildren(
    document.createRange().createContextualFragment(renderFooter()),
  );
document.body.append(
  document.createRange().createContextualFragment(renderFloatingActions()),
);
document.querySelectorAll("[data-icon]").forEach((element) => {
  element.innerHTML = icons[element.dataset.icon] || icons.code;
});

const root = document.documentElement;
const savedTheme = localStorage.getItem("khaleed-theme");
if (savedTheme) root.dataset.theme = savedTheme;
const themeButton = document.querySelector(".theme-toggle");
const syncTheme = () => {
  const light = root.dataset.theme === "light";
  if (themeButton) {
    themeButton.setAttribute(
      "aria-label",
      `Switch to ${light ? "dark" : "light"} theme`,
    );
    themeButton.querySelector("span").textContent = light ? "☾" : "☀";
  }
};
syncTheme();
themeButton?.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  localStorage.setItem("khaleed-theme", root.dataset.theme);
  syncTheme();
});

const menu = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-nav");
menu?.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") === "true";
  menu.setAttribute("aria-expanded", String(!open));
  menu.querySelector("span").textContent = open ? "☰" : "×";
  navigation?.classList.toggle("is-open", !open);
});
navigation?.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    menu?.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  }),
);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    menu?.setAttribute("aria-expanded", "false");
    navigation?.classList.remove("is-open");
  }
});

const observer = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }),
  { threshold: 0.1 },
);
document.querySelectorAll(".reveal").forEach((item, index) => {
  item.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 70}ms`);
  observer.observe(item);
});

const philosophyControls = document.querySelector('[data-philosophy-controls]');
if (philosophyControls) {
  const canvas = document.querySelector('[data-philosophy-canvas]');
  const caption = document.querySelector('[data-philosophy-caption]');
  const index = document.querySelector('[data-philosophy-index]');
  const choices = { build: ['Ideas take shape.', '01 / 03'], innovate: ['Possibilities connect.', '02 / 03'], educate: ['Knowledge travels.', '03 / 03'] };
  const buttons = [...philosophyControls.querySelectorAll('[data-philosophy-state]')];
  buttons.forEach(button => button.addEventListener('click', () => {
    const state = button.dataset.philosophyState;
    if (!choices[state]) return;
    canvas.dataset.state = state;
    caption.textContent = choices[state][0];
    index.textContent = choices[state][1];
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  }));
  philosophyControls.hidden = false;
}

initJourneyGallery();

const storyContent = document.querySelector("[data-story-content]");
const journeyStages = [...document.querySelectorAll("[data-journey-stage]")];
const journeyLinks = [...document.querySelectorAll("[data-journey-link]")];
if (journeyStages.length) {
  let journeyFrame = 0;
  const updateJourney = () => {
    journeyFrame = 0;
    const threshold = window.innerHeight * .55;
    let active = -1;
    journeyStages.forEach((stage, index) => { if (!stage.hidden && stage.getBoundingClientRect().top <= threshold) active = index; });
    journeyStages.forEach((stage, index) => {
      stage.classList.toggle("is-active", index === active);
      stage.classList.toggle("is-complete", index < active);
      if (journeyLinks[index]) {
        if (index === active) journeyLinks[index].setAttribute("aria-current", "location");
        else journeyLinks[index].removeAttribute("aria-current");
      }
    });
  };
  const scheduleJourney = () => { if (!journeyFrame) journeyFrame = requestAnimationFrame(updateJourney); };
  window.addEventListener("scroll", scheduleJourney, { passive: true });
  window.addEventListener("resize", scheduleJourney);
  scheduleJourney();
}
const journeyFilters = document.querySelector('.journey-filters');
if (journeyFilters) {
  const buttons = [...journeyFilters.querySelectorAll('[data-journey-filter]')];
  const count = journeyFilters.querySelector('[data-journey-count]');
  const applyFilter = (category) => {
    let visible = 0;
    journeyStages.forEach(stage => { stage.hidden = category !== 'All' && stage.dataset.category !== category; if (!stage.hidden) visible++; });
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.journeyFilter === category)));
    count.textContent = `${visible} ${visible === 1 ? 'experience' : 'experiences'}`;
    window.dispatchEvent(new Event('resize'));
  };
  buttons.forEach(button => button.addEventListener('click', () => applyFilter(button.dataset.journeyFilter)));
  document.querySelectorAll('.journey-organizations a[href^="#journey-stage-"]').forEach(link => link.addEventListener('click', () => applyFilter('All')));
  journeyFilters.hidden = false;
  applyFilter('All');
}
const storyProgress = document.querySelector(".story-reading-progress");
const storyChapters = [...document.querySelectorAll("[data-story-chapter]")];
const storyLinks = [...document.querySelectorAll(".story-chapter-link")].filter(
  (link) => document.getElementById(link.hash.slice(1)),
);

if (storyContent && storyProgress) {
  storyProgress.hidden = false;
  let lastProgress = -1;
  let progressFrame = 0;
  const updateStoryProgress = () => {
    const bounds = storyContent.getBoundingClientRect();
    const start = bounds.top + window.scrollY;
    const end = start + storyContent.offsetHeight - window.innerHeight;
    const progress =
      end <= start
        ? 100
        : Math.min(100, Math.max(0, ((window.scrollY - start) / (end - start)) * 100));
    storyProgress.firstElementChild.style.transform = `scaleX(${progress / 100})`;
    const value = Math.round(progress);
    if (value !== lastProgress) {
      storyProgress.setAttribute("aria-valuenow", String(value));
      lastProgress = value;
    }
  };
  const scheduleStoryProgress = () => {
    if (progressFrame) return;
    progressFrame = window.requestAnimationFrame(() => {
      progressFrame = 0;
      updateStoryProgress();
    });
  };
  const resizeObserver = new ResizeObserver(scheduleStoryProgress);
  resizeObserver.observe(storyContent);
  window.addEventListener("scroll", scheduleStoryProgress, { passive: true });
  window.addEventListener("resize", scheduleStoryProgress);
  window.addEventListener("load", scheduleStoryProgress, { once: true });
  document.addEventListener(
    "load",
    (event) => {
      if (event.target instanceof HTMLImageElement && storyContent.contains(event.target)) {
        scheduleStoryProgress();
      }
    },
    true,
  );
  document.fonts?.ready.then(scheduleStoryProgress);
  scheduleStoryProgress();
}

if (storyChapters.length && storyLinks.length) {
  const setActiveStoryChapter = (id) => {
    storyLinks.forEach((link) => {
      if (link.hash === `#${id}`) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    const activeLink = storyLinks.find((link) => link.hash === `#${id}`);
    if (activeLink && activeLink.parentElement.scrollWidth > activeLink.parentElement.clientWidth) {
      activeLink.parentElement.scrollLeft = activeLink.offsetLeft - activeLink.parentElement.offsetLeft - 16;
    }
  };
  const hashTarget = window.location.hash.slice(1);
  if (hashTarget && storyChapters.some((chapter) => chapter.id === hashTarget)) {
    setActiveStoryChapter(hashTarget);
  }
  let chapterFrame = 0;
  const updateChapter = () => {
    chapterFrame = 0;
    const boundary = Math.min(window.innerHeight * .4, 220);
    let active = storyChapters[0];
    for (const chapter of storyChapters) {
      if (chapter.getBoundingClientRect().top <= boundary) active = chapter;
    }
    if (active && !storyLinks.some(link => link.hash === `#${active.id}` && link.getAttribute("aria-current") === "location")) setActiveStoryChapter(active.id);
  };
  const scheduleChapter = () => { if (!chapterFrame) chapterFrame = requestAnimationFrame(updateChapter); };
  window.addEventListener("scroll", scheduleChapter, { passive: true });
  window.addEventListener("resize", scheduleChapter);
  scheduleChapter();

  window.addEventListener("hashchange", () => {
    const id = window.location.hash.slice(1);
    if (storyChapters.some((chapter) => chapter.id === id)) {
      setActiveStoryChapter(id);
    }
  });
}

const header = document.querySelector(".site-header");
const syncHeader = () =>
  header?.classList.toggle("is-scrolled", window.scrollY > 18);
syncHeader();
window.addEventListener("scroll", syncHeader, { passive: true });

document.querySelector("#contact-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const subject = encodeURIComponent(`Website enquiry: ${data.get("service")}`);
  const body = encodeURIComponent(`Name: ${data.get("name")}\nEmail: ${data.get("email")}\nPhone: ${data.get("phone") || "Not provided"}\nService: ${data.get("service")}\n\n${data.get("message")}`);
  window.location.href = `mailto:adedokunkhaleed@gmail.com?subject=${subject}&body=${body}`;
  const note = document.querySelector("#form-note");
  if (note)
    note.textContent =
      "Your email app has been opened with the enquiry details.";
});
