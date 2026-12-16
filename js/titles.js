/* Henbane Books: the A–Z title list
 * Filters the list by search text and by collection and keeps the
 * letter index in step. Collection links on the home page open
 * /titles/?collection=<slug>, which arrives here already filtered.
 *
 * Expects markup:
 *   #title-search (input), #title-collection (select), #title-empty,
 *   .letter-group[data-letter] > .title-row[data-search][data-tags]
 *   .letter-index a[href="#letter-X"]
 */
(function () {
  "use strict";

  var search = document.getElementById("title-search");
  var select = document.getElementById("title-collection");
  var empty = document.getElementById("title-empty");
  var groups = Array.prototype.slice.call(document.querySelectorAll(".letter-group"));
  var rows = Array.prototype.slice.call(document.querySelectorAll(".title-row"));
  if (!search || !select || !rows.length) return;

  function normalise(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function apply() {
    var words = normalise(search.value).split(" ").filter(Boolean);
    var tag = select.value;
    var shown = 0;

    rows.forEach(function (row) {
      var hay = row.getAttribute("data-search");
      var tags = row.getAttribute("data-tags") || "";
      var ok = (!tag || tags.split(" ").indexOf(tag) !== -1) &&
        words.every(function (w) { return hay.indexOf(w) !== -1; });
      row.hidden = !ok;
      if (ok) shown++;
    });

    groups.forEach(function (g) {
      var visible = g.querySelector(".title-row:not([hidden])");
      g.hidden = !visible;
      var letterLink = document.querySelector('.letter-index [data-letter="' + g.getAttribute("data-letter") + '"]');
      if (letterLink) letterLink.classList.toggle("is-empty", !visible);
    });

    // The site never shows how many books there are, so no running count here;
    // the empty message below covers a search with no matches.
    if (empty) empty.hidden = shown !== 0;
  }

  rows.forEach(function (row) {
    row.setAttribute("data-search", normalise(row.textContent));
  });

  search.addEventListener("input", apply);
  select.addEventListener("change", apply);

  // ?collection=<slug> picks the collection; changing it keeps the address shareable
  var wanted = new URLSearchParams(window.location.search).get("collection");
  for (var i = 0; i < select.options.length; i++) {
    if (wanted && select.options[i].value === wanted) select.value = wanted;
  }
  select.addEventListener("change", function () {
    var url = new URL(window.location.href);
    if (select.value) url.searchParams.set("collection", select.value);
    else url.searchParams.delete("collection");
    history.replaceState(null, "", url);
  });

  apply();
})();
