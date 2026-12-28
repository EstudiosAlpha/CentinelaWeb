(() => {
  const viewer = document.querySelector(".capture-viewer");
  if (!viewer?.showModal) return;

  const heading = viewer.querySelector(".viewer-heading");
  const stage = viewer.querySelector(".viewer-stage");
  const choices = Array.from(viewer.querySelectorAll("[data-image]"));
  const screenshots = new Map();
  let selected = 0;

  // Reuse the full-resolution screenshots already shown on the landing page.
  for (const link of document.querySelectorAll(".capture-phone, .gallery-action")) {
    const index = choices.findIndex(choice => link.href.endsWith("/" + choice.dataset.image + ".webp"));
    if (index < 0) continue;
    const screenshot = link.querySelector("img");
    if (screenshot) screenshots.set(index, screenshot.cloneNode());

    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      selectImage(index);
      viewer.showModal();
    });
  }

  function selectImage(index) {
    selected = (index + choices.length) % choices.length;
    const choice = choices[selected];
    if (!screenshots.has(selected)) {
      const screenshot = new Image();
      screenshot.alt = choice.textContent;
      screenshot.src = "assets/images/capturas/" + choice.dataset.image + ".webp";
      screenshots.set(selected, screenshot);
    }
    const screenshot = screenshots.get(selected);
    stage.replaceChildren(screenshot);
    heading.textContent = choice.textContent;
    choices.forEach((button, i) => button.setAttribute("aria-pressed", String(i === selected)));
  }

  choices.forEach((button, index) => {
    button.addEventListener("click", () => selectImage(index));
  });

  viewer.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    selectImage(selected + (event.key === "ArrowRight" ? 1 : -1));
    if (choices.includes(document.activeElement)) choices[selected].focus();
  });

  viewer.addEventListener("click", event => {
    if (event.target === viewer || event.target === stage) viewer.close();
  });

  let start;
  stage.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });

  stage.addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      selectImage(selected + (dx < 0 ? 1 : -1));
    }
    start = null;
  });
})();
