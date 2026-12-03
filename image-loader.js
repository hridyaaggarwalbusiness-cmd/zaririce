const zariImageFiles = [
  "biryani.webp",
  "classic.webp",
  "collection.webp",
  "craft-cleaning.webp",
  "craft-inspection.webp",
  "craft-mill.webp",
  "craft-packing.webp",
  "craft-selection.webp",
  "craft-sorting.webp",
  "curtain.webp",
  "facility.webp",
  "factory-equipment.png",
  "factory-facility.png",
  "food-real.webp",
  "grain-real.webp",
  "harvest.webp",
  "hero-crop.webp",
  "hero.webp",
  "journey-collection.webp",
  "journey-facility.png",
  "journey-food-real.webp",
  "journey-grain-real.png",
  "journey-harvest.png",
  "journey-paddy.png",
  "journey-processing.png",
  "journey-raw-rice.webp",
  "journey-reveal.webp",
  "journey-royal.webp",
  "paddy.webp",
  "pearl.webp",
  "process-stage-1.png",
  "process-stage-2.png",
  "process-stage-3.png",
  "process-stage-4.png",
  "process-stage-5.png",
  "processing.webp",
  "raw-rice.webp",
  "reveal-alt.webp",
  "reveal.webp",
  "royal.webp",
  "signature.webp",
  "story-farm.png",
  "story-farmer.png",
];

(() => {
  const dialog = document.getElementById('image-loader');
  const progress = dialog.querySelector('progress');
  const status = dialog.querySelector('p');
  const welcome = status.textContent;
  const retry = dialog.querySelector('button');
  const pending = new Set(zariImageFiles);
  progress.max = pending.size;
  progress.value = 0;
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.showModal();

  // Give the welcome line time on screen even when every image is cached.
  const welcomeShown = new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 2400)));
  });

  async function loadImages() {
    retry.hidden = true;
    status.textContent = welcome;
    await Promise.allSettled(Array.from(pending, async file => {
      const image = new Image();
      image.src = 'assets/' + file;
      await image.decode();
      pending.delete(file);
      progress.value = progress.max - pending.size;
    }));
    if (pending.size) {
      status.textContent = 'Some images could not load. Check your connection and retry.';
      retry.hidden = false;
      return;
    }
    await Promise.all([welcomeShown, ZariImages.ready]);
    dialog.close();
  }

  retry.onclick = loadImages;
  loadImages();
})();
