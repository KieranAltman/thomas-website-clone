import "./avatar-field.js";

const menuButton = document.querySelector(".menu-button");
const drawer = document.querySelector(".drawer");
const backdrop = document.querySelector(".backdrop");

function setDrawer(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  drawer.setAttribute("aria-hidden", String(!open));

  if (open) {
    backdrop.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
    });
    return;
  }

  backdrop.classList.remove("is-open");
  drawer.classList.remove("is-open");
  setTimeout(() => { backdrop.hidden = true; }, 225);
}

menuButton.addEventListener("click", () => {
  setDrawer(menuButton.getAttribute("aria-expanded") !== "true");
});
backdrop.addEventListener("click", () => setDrawer(false));
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setDrawer(false);
});
