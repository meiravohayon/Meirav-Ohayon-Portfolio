document.getElementById("year").textContent = new Date().getFullYear();

const paintingsGrid = document.getElementById("gallery");
const paperGrid = document.getElementById("paper-gallery");
// Painting indices in on-screen order, used by the lightbox arrows.
const displayOrder = [];
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxTitle = document.getElementById("lightbox-title");
const lightboxMeta = document.getElementById("lightbox-meta");
const lightboxDescription = document.getElementById("lightbox-description");

function meta(p) {
  return [p.year, p.medium, p.size, p.series && `${p.series} series`].filter(Boolean).join(" · ");
}

function renderThumb(p) {
  return p.image
    ? `<img src="${p.image}" alt="${p.title}">`
    : `<span class="placeholder-label">${p.title}</span>`;
}

let currentIndex = -1;

function openLightbox(index) {
  currentIndex = index;
  const p = PAINTINGS[currentIndex];
  lightboxImage.innerHTML = p.image
    ? `<img src="${p.image}" alt="${p.title}">`
    : `<span class="placeholder-label">${p.title}</span>`;
  lightboxTitle.textContent = p.title;
  lightboxMeta.textContent = meta(p);
  lightboxDescription.textContent = p.description || "";
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = "";
}

function step(delta) {
  const position = displayOrder.indexOf(currentIndex) + delta;
  openLightbox(displayOrder[(position + displayOrder.length) % displayOrder.length]);
}

function showPrev() {
  step(-1);
}

function showNext() {
  step(1);
}

function createPaintingButton(p, index) {
  const button = document.createElement("button");
  button.className = "painting";
  button.innerHTML = `
    <span class="painting-image">${renderThumb(p)}</span>
    <span class="painting-caption">
      <h3>${p.title}</h3>
      <p>${meta(p)}</p>
    </span>
  `;
  button.addEventListener("click", () => openLightbox(index));
  return button;
}

// Build render units (single paintings or grouped rows), then sort them
// with the long (240 cm) works first, and by year within that (oldest first;
// undated pieces go last).
const units = [];
for (let i = 0; i < PAINTINGS.length; ) {
  const p = PAINTINGS[i];
  if (p.group) {
    const indices = [];
    let j = i;
    while (j < PAINTINGS.length && PAINTINGS[j].group === p.group) {
      indices.push(j);
      j++;
    }
    const years = indices.map((idx) => PAINTINGS[idx].year).filter(Boolean);
    units.push({ indices, year: years.length ? Math.min(...years) : Infinity });
    i = j;
  } else {
    units.push({ indices: [i], year: p.year || Infinity });
    i++;
  }
}

const isLong = (unit) => /\b240\b/.test(PAINTINGS[unit.indices[0]].size);
units.sort((a, b) => isLong(b) - isLong(a) || a.year - b.year);

// A work with placeAfter is shown right after the work with that title.
units
  .filter((u) => PAINTINGS[u.indices[0]].placeAfter)
  .forEach((unit) => {
    units.splice(units.indexOf(unit), 1);
    const title = PAINTINGS[unit.indices[0]].placeAfter;
    const target = units.findIndex((u) => u.indices.some((i) => PAINTINGS[i].title === title));
    units.splice(target < 0 ? units.length : target + 1, 0, unit);
  });

function renderSection(container, sectionUnits) {
  sectionUnits.forEach((unit) => {
    let parent = container;
    if (unit.indices.length > 1) {
      parent = document.createElement("div");
      parent.className = "painting-group";
      parent.style.setProperty("--group-size", unit.indices.length);
      container.appendChild(parent);
    }
    unit.indices.forEach((idx) => {
      parent.appendChild(createPaintingButton(PAINTINGS[idx], idx));
      displayOrder.push(idx);
    });
  });
}

const isOnPaper = (unit) => /paper/i.test(PAINTINGS[unit.indices[0]].medium);
renderSection(paintingsGrid, units.filter((u) => !isOnPaper(u)));
renderSection(paperGrid, units.filter(isOnPaper));

document.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
document.querySelector(".lightbox-prev").addEventListener("click", showPrev);
document.querySelector(".lightbox-next").addEventListener("click", showNext);
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (lightbox.hidden) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showPrev();
  if (e.key === "ArrowRight") showNext();
});
