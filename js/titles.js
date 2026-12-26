/* Henbane Books: the A–Z title list
 * Filters the list by search text, by collection and by letter. A letter shows every book
 * whose title starts with it or whose author's surname starts with it (the surname is then
 * shown in bold). Search and a letter don't mix: typing clears the letter, and choosing a
 * letter clears the search. Collection links on the home page open /titles/?collection=<slug>,
 * which arrives here already filtered; the chosen letter is kept in the address the same way,
 * so Back from a book page returns to the same list.
 *
 * Expects markup:
 *   #title-search (input), #title-collection (select), #title-empty, #letter-filter-head,
 *   .letter-index button[data-letter] ("" for All),
 *   .letter-groups > .letter-group > .title-row[data-letters][data-tags]
 *   .title-row__surname[data-letter]
 */
(function () {
  "use strict";

  var search = document.getElementById("title-search");
  var select = document.getElementById("title-collection");
  var empty = document.getElementById("title-empty");
  var head = document.getElementById("letter-filter-head");
  var wrap = document.querySelector(".letter-groups");
  var slice = function (list) { return Array.prototype.slice.call(list); };
  var groups = slice(document.querySelectorAll(".letter-group"));
  var rows = slice(document.querySelectorAll(".title-row"));
  var buttons = slice(document.querySelectorAll(".letter-index button[data-letter]"));
  if (!search || !select || !rows.length) return;

  var letter = "";

  function normalise(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  rows.forEach(function (row) {
    row.setAttribute("data-search", normalise(row.textContent));
    row._letters = (row.getAttribute("data-letters") || "").split(" ").filter(Boolean);
    row._tags = (row.getAttribute("data-tags") || "").split(" ").filter(Boolean);
    row._surnames = slice(row.querySelectorAll(".title-row__surname"));
  });

  function apply() {
    var words = normalise(search.value).split(" ").filter(Boolean);
    var tag = select.value;
    var available = {};   // letters that still have a book with this search and collection

    rows.forEach(function (row) {
      var hay = row.getAttribute("data-search");
      row._base = (!tag || row._tags.indexOf(tag) !== -1) &&
        words.every(function (w) { return hay.indexOf(w) !== -1; });
      if (row._base) row._letters.forEach(function (l) { available[l] = true; });
    });

    // a collection without any books under the chosen letter goes back to All
    if (letter && !available[letter]) letter = "";

    var shown = 0;
    rows.forEach(function (row) {
      var ok = row._base && (!letter || row._letters.indexOf(letter) !== -1);
      row.hidden = !ok;
      if (ok) shown++;
      row._surnames.forEach(function (s) {
        s.classList.toggle("is-match", !!letter && s.getAttribute("data-letter") === letter);
      });
    });

    groups.forEach(function (g) { g.hidden = !g.querySelector(".title-row:not([hidden])"); });
    if (wrap) wrap.classList.toggle("is-filtered", !!letter);
    if (head) { head.textContent = letter; head.hidden = !letter; }

    buttons.forEach(function (b) {
      var l = b.getAttribute("data-letter");
      b.setAttribute("aria-pressed", String(l === letter));
      b.disabled = !!l && !available[l];
    });

    // The site never shows how many books there are, so no running count here;
    // the empty message below covers a search with no matches.
    if (empty) empty.hidden = shown !== 0;
  }

  // ?collection=<slug>&letter=<L> keep the address shareable, and Back returns to the same list
  function remember() {
    var url = new URL(window.location.href);
    if (select.value) url.searchParams.set("collection", select.value);
    else url.searchParams.delete("collection");
    if (letter) url.searchParams.set("letter", letter);
    else url.searchParams.delete("letter");
    history.replaceState(null, "", url);
  }

  search.addEventListener("input", function () {
    if (search.value.trim() && letter) letter = "";
    apply();
    remember();
  });
  select.addEventListener("change", function () { apply(); remember(); });
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var l = b.getAttribute("data-letter");
      letter = l === letter ? "" : l;   // choosing the same letter again goes back to All
      if (letter) search.value = "";
      apply();
      remember();
    });
  });

  var params = new URLSearchParams(window.location.search);
  var wantedCollection = params.get("collection");
  for (var i = 0; i < select.options.length; i++) {
    if (wantedCollection && select.options[i].value === wantedCollection) select.value = wantedCollection;
  }
  var wantedLetter = (params.get("letter") || "").toUpperCase();
  if (buttons.some(function (b) { return wantedLetter && b.getAttribute("data-letter") === wantedLetter; })) letter = wantedLetter;

  apply();
})();
