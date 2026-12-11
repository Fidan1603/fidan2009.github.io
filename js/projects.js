document.querySelectorAll(".project-image-wrap img").forEach((image) => {
  const showFallback = () => {
    image.classList.add("is-missing");
  };
  image.addEventListener("error", showFallback, { once: true });
  if (image.complete && image.naturalWidth === 0) showFallback();
});

document.querySelectorAll(".project-actions a[target='_blank']").forEach((link) => {
  const isYouTubeUrl = /^https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(link.href);
  link.parentElement.hidden = !isYouTubeUrl;
});
