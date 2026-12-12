const menuButton = document.querySelector(".nav-toggle");
const primaryNav = document.querySelector("#primary-nav");

if (menuButton && primaryNav) {
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      menuButton.setAttribute("aria-expanded", "false");
      primaryNav.classList.remove("is-open");
    }
  });
}

const emailCode = [51, 54, 54, 50, 53, 48, 50, 51, 57, 43, 70, 105, 100, 97, 110, 49, 54, 48, 51, 64, 117, 115, 101, 114, 115, 46, 110, 111, 114, 101, 112, 108, 121, 46, 103, 105, 116, 104, 117, 98, 46, 99, 111, 109];
const emailAddress = String.fromCharCode(...emailCode);

function configureEmailLink(link) {
  link.href = `mailto:${emailAddress}`;
  link.textContent = emailAddress;
}

document.querySelectorAll("[data-email-link]").forEach(configureEmailLink);

const emailObserver = new MutationObserver((records) => {
  records.forEach((record) => {
    record.addedNodes.forEach((node) => {
      if (!(node instanceof Element)) return;
      if (node.matches("[data-email-link]")) configureEmailLink(node);
      node.querySelectorAll("[data-email-link]").forEach(configureEmailLink);
    });
  });
});

emailObserver.observe(document.body, { childList: true, subtree: true });

const headline = document.querySelector(".kinetic-title");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (headline && !reduceMotion) {
  const staticCopy = headline.querySelector(".headline-static");
  const animatedCopy = headline.querySelector(".headline-animated");

  if (staticCopy && animatedCopy) {
    const segments = [
      { tag: "span", text: "A robot can " },
      { tag: "em", text: "drift" },
      { tag: "span", text: "." },
      { tag: "span", text: " I wrote that down." }
    ].map(({ tag, text }) => {
      const element = document.createElement(tag);
      animatedCopy.appendChild(element);
      return { element, text, index: 0 };
    });
    const cursor = document.createElement("span");
    cursor.className = "typewriter-cursor";
    cursor.setAttribute("aria-hidden", "true");
    animatedCopy.appendChild(cursor);
    headline.classList.add("typewriter-ready");

    let segmentIndex = 0;
    let timerId = 0;
    const typeNextCharacter = () => {
      while (segmentIndex < segments.length && segments[segmentIndex].index >= segments[segmentIndex].text.length) {
        segmentIndex += 1;
      }

      if (segmentIndex === segments.length) {
        timerId = window.setTimeout(() => {
          cursor.classList.add("is-fading");
        }, 3000);
        return;
      }

      const segment = segments[segmentIndex];
      segment.element.textContent += segment.text[segment.index];
      segment.index += 1;
      const pause = segment.text === "." && segment.index === segment.text.length
        ? 520
        : 92 + Math.random() * 16;
      timerId = window.setTimeout(typeNextCharacter, pause);
    };

    timerId = window.setTimeout(typeNextCharacter, 400);
    window.addEventListener("pagehide", () => window.clearTimeout(timerId), { once: true });
  }
}

const educationReveals = Array.from(document.querySelectorAll("[data-education-reveal]"));
const educationMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

if (educationReveals.length && !educationMotionPreference.matches &&
  typeof window.IntersectionObserver === "function") {
  document.body.classList.add("education-reveal-ready");
  const educationObserver = new IntersectionObserver((entries) => {
    const visibleEntries = entries
      .filter((entry) => entry.isIntersecting)
      .sort((left, right) => educationReveals.indexOf(left.target) - educationReveals.indexOf(right.target));
    visibleEntries.forEach((entry, index) => {
      educationObserver.unobserve(entry.target);
      window.setTimeout(() => entry.target.classList.add("is-visible"), index * 110);
    });
  }, { threshold: 0.25 });

  educationReveals.forEach((element) => educationObserver.observe(element));
}
