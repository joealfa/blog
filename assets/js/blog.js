(function () {
  const tagLinks = Array.from(document.querySelectorAll(".tag-filter, .tag-pill"));
  const clearLink = document.querySelector(".tag-filter-clear");
  const tagCloud = document.getElementById("tag-cloud");
  const tagItems = tagCloud ? Array.from(tagCloud.querySelectorAll("li")) : [];
  const tagSearch = document.getElementById("tag-search");
  const tagMore = document.querySelector(".tag-more");
  const tagSearchEmpty = document.querySelector(".tag-search-empty");
  const moreLabel = tagMore ? tagMore.textContent : "";
  const posts = Array.from(document.querySelectorAll(".post-card"));
  const monthHeadings = Array.from(document.querySelectorAll(".month-heading"));
  const yearHeadings = Array.from(document.querySelectorAll(".year-heading"));
  const emptyNote = document.querySelector(".filter-empty");
  const status = document.querySelector(".filter-status");
  let activeTag = null;

  function applyFilter(announce) {
    posts.forEach(function (post) {
      if (!activeTag) {
        post.hidden = false;
        return;
      }
      const tags = (post.getAttribute("data-tags") || "").trim().split(/\s+/);
      post.hidden = tags.indexOf(activeTag) === -1;
    });

    monthHeadings.forEach(function (heading) {
      const postsGrid = heading.nextElementSibling;
      if (!postsGrid || !postsGrid.classList.contains("posts-grid")) return;
      const visible = postsGrid.querySelectorAll(".post-card:not([hidden])").length;
      heading.hidden = visible === 0;
      postsGrid.hidden = visible === 0;
    });

    yearHeadings.forEach(function (heading) {
      let nextEl = heading.nextElementSibling;
      let hasVisibleMonths = false;
      while (nextEl && !nextEl.classList.contains("year-heading")) {
        if (nextEl.classList.contains("month-heading") && !nextEl.hidden) {
          hasVisibleMonths = true;
          break;
        }
        nextEl = nextEl.nextElementSibling;
      }
      heading.hidden = !hasVisibleMonths;
    });

    tagLinks.forEach(function (link) {
      const on = link.dataset.tag === activeTag;
      link.classList.toggle("active", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    if (clearLink) clearLink.hidden = !activeTag;
    if (emptyNote) emptyNote.hidden = posts.some(function (post) { return !post.hidden; });
    if (announce && status) {
      status.textContent = activeTag
        ? "Showing posts tagged " + activeTag
        : "Showing all posts";
    }
    revealActiveTag();
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    if (activeTag) url.searchParams.set("tag", activeTag);
    else url.searchParams.delete("tag");
    history.replaceState(null, "", url);
  }

  function setTag(tag) {
    activeTag = activeTag === tag ? null : tag;
    syncUrl();
    applyFilter(true);
  }

  function revealActiveTag() {
    tagItems.forEach(function (item) {
      const link = item.querySelector("[data-tag]");
      const current =
        !!activeTag &&
        item.classList.contains("tag-rare") &&
        link &&
        link.dataset.tag === activeTag;
      item.classList.toggle("is-current", current);
    });
  }

  function filterTagList() {
    if (!tagCloud) return;
    const query = tagSearch ? tagSearch.value.trim().toLowerCase() : "";
    tagCloud.classList.toggle("is-filtering", query.length > 0);
    let matches = 0;
    tagItems.forEach(function (item) {
      const text = item.textContent.toLowerCase();
      const match = !query || text.indexOf(query) !== -1;
      item.hidden = !match;
      if (match) matches += 1;
    });
    if (tagSearchEmpty) tagSearchEmpty.hidden = matches > 0;
    if (tagMore) tagMore.hidden = query.length > 0;
  }

  tagLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      setTag(link.dataset.tag);
      if (tagSearch && link.classList.contains("tag-filter")) {
        tagSearch.value = "";
        filterTagList();
        revealActiveTag();
      }
    });
  });

  if (tagSearch) tagSearch.addEventListener("input", filterTagList);

  if (tagMore && tagCloud) {
    tagMore.addEventListener("click", function () {
      const open = tagCloud.classList.toggle("is-expanded");
      tagMore.setAttribute("aria-expanded", open ? "true" : "false");
      tagMore.textContent = open ? "Show fewer" : moreLabel;
    });
  }

  if (clearLink) {
    clearLink.addEventListener("click", function (event) {
      event.preventDefault();
      activeTag = null;
      syncUrl();
      applyFilter(true);
    });
  }

  const initial = new URLSearchParams(window.location.search).get("tag");
  if (initial) activeTag = initial;
  applyFilter(Boolean(initial));
  revealActiveTag();
})();
