/* Henbane Books: book page
 * - Back returns to the page the visitor came from on this site (keeping their place),
 *   or to All titles if they arrived from elsewhere.
 * - Photo viewer: arrows, the small photos, arrow keys and swiping change the large photo.
 *   The viewer has a fixed size, so nothing on the page moves when the photo changes.
 */
(function () {
  "use strict";

  var back = document.querySelector("[data-back]");
  if (back) {
    back.addEventListener("click", function (e) {
      try {
        if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
          e.preventDefault();
          history.back();
        }
      } catch (err) { /* follow the link instead */ }
    });
  }

  var gallery = document.querySelector(".gallery");
  var stage = gallery && gallery.querySelector(".gallery__stage");
  var img = stage && stage.querySelector(".gallery__image");
  var thumbs = gallery ? Array.prototype.slice.call(gallery.querySelectorAll(".gallery__thumbs button")) : [];
  if (!img || thumbs.length < 2) return;

  var prev = stage.querySelector(".gallery__nav--prev");
  var next = stage.querySelector(".gallery__nav--next");
  var count = stage.querySelector(".gallery__count span");
  var current = 0;

  function show(i) {
    current = (i + thumbs.length) % thumbs.length;
    var t = thumbs[current];
    img.removeAttribute("width");
    img.removeAttribute("height");
    img.src = t.getAttribute("data-src");
    img.alt = t.getAttribute("data-alt") || "";
    thumbs.forEach(function (b, j) {
      if (j === current) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    if (count) count.textContent = String(current + 1);
    // fetch the photos either side, so the next arrow press is instant
    [current + 1, current - 1].forEach(function (k) {
      new Image().src = thumbs[(k + thumbs.length) % thumbs.length].getAttribute("data-src");
    });
  }

  thumbs.forEach(function (b, i) { b.addEventListener("click", function () { show(i); }); });
  prev.hidden = false;
  next.hidden = false;
  prev.addEventListener("click", function () { show(current - 1); });
  next.addEventListener("click", function () { show(current + 1); });

  gallery.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
  });

  var startX = null;
  stage.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();
