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
