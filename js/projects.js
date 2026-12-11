document.querySelectorAll(".project-image-wrap img").forEach((image) => {
  const showFallback = () => {
    image.classList.add("is-missing");
  };
  image.addEventListener("error", showFallback, { once: true });
  if (image.complete && image.naturalWidth === 0) showFallback();
});
