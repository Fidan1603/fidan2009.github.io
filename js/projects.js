document.querySelectorAll(".project-image-wrap img").forEach((image) => {
  image.addEventListener("error", () => {
    image.alt = "Project image placeholder could not be loaded.";
  }, { once: true });
});
