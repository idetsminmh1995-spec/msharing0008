(() => {
  const trigger = document.querySelector("[data-create-video-toggle]");
  const menu = document.querySelector("[data-create-video-menu]");

  if (!trigger || !menu) return;

  const closeMenu = () => {
    menu.hidden = true;
    menu.setAttribute("aria-hidden", "true");
    trigger.setAttribute("aria-expanded", "false");
  };

  trigger.addEventListener("click", () => {
    const isOpen = !menu.hidden;
    menu.hidden = isOpen;
    menu.setAttribute("aria-hidden", String(isOpen));
    trigger.setAttribute("aria-expanded", String(!isOpen));
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".create-video-control")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
      trigger.focus();
    }
  });
})();
