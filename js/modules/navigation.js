export function initNavigation() {
  const burger = document.querySelector("[data-burger]");
  const nav = document.querySelector("[data-nav]");
  if (!burger || !nav) {
    return;
  }

  function closeMenu() {
    burger.classList.remove("burger--open");
    nav.classList.remove("nav--open");
    burger.setAttribute("aria-expanded", "false");
  }

  function toggleMenu() {
    const willOpen = !nav.classList.contains("nav--open");
    burger.classList.toggle("burger--open", willOpen);
    nav.classList.toggle("nav--open", willOpen);
    burger.setAttribute("aria-expanded", String(willOpen));
  }

  burger.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleMenu();
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (event) => {
    if (nav.classList.contains("nav--open") && !nav.contains(event.target) && event.target !== burger) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("nav--open")) {
      closeMenu();
      burger.focus();
    }
  });
}
