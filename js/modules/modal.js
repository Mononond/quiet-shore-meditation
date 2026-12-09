export function createModalController(modalEl) {
  if (!modalEl) {
    return null;
  }

  const closeBtn = modalEl.querySelector("[data-modal-close]");
  let lastTrigger = null;

  function close() {
    modalEl.setAttribute("hidden", "");
    document.body.style.overflow = "";
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  function open(triggerEl = null) {
    lastTrigger = triggerEl || document.activeElement;
    modalEl.removeAttribute("hidden");
    document.body.style.overflow = "hidden";
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", close);
  }

  modalEl.addEventListener("click", (event) => {
    if (event.target === modalEl) {
      close();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modalEl.hasAttribute("hidden")) {
      close();
    }
  });

  return { open, close };
}
