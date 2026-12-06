// The release cards in the HTML also work when the page is opened as a local file.
(async function refreshNews() {
  if (!/^https?:$/.test(location.protocol)) return;

  const grid = document.querySelector(".release-grid");
  const cards = new Map(Array.from(grid.children, card =>
    [new URL(card.querySelector("a").href).pathname.split("/").pop(), card]
  ));
  const directory = new URL("noticias/", document.baseURI);
  const localFile = path => {
    if (typeof path !== "string" || !path) return null;
    const url = new URL(path, directory);
    return url.origin === directory.origin && url.pathname.startsWith(directory.pathname) ? url : null;
  };
  const pageLanguage = new URLSearchParams(location.search).get("lang");
  const articleUrl = file => {
    const url = localFile(file);
    if (url && pageLanguage === document.documentElement.lang) url.searchParams.set("lang", pageLanguage);
    return url;
  };

  let posts;
  try {
    const response = await fetch(new URL("posts.json", directory));
    if (!response.ok) return;
    posts = await response.json();
  } catch {
    return;
  }
  if (!Array.isArray(posts)) return;
  const articles = posts.filter(post =>
    post && typeof post.title === "string" && localFile(post.file) && Number.isFinite(Date.parse(post.date))
  );
  const recent = articles.slice(0, 3);
  const existingFiles = [...cards.keys()];
  if (!recent.length || (recent.length === cards.size && recent.every((post, index) => post.file === existingFiles[index]))) return;

  const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang, {
    day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid"
  });
  const template = grid.firstElementChild;
  const next = recent.map(post => {
    if (cards.has(post.file)) return cards.get(post.file);

    const card = template.cloneNode(true);
    card.querySelector("a").href = articleUrl(post.file).href;
    card.querySelector("img").src = localFile(post.image)?.href || "assets/images/sierra.webp";
    const versionLabel = post.title.match(/^Centinela\s+\d+(?:\.\d+)+/i)?.[0];
    const title = versionLabel ? post.title.slice(versionLabel.length).replace(/^[\s·:–—-]+/, "") : post.title;
    card.querySelector(".release-meta span").textContent = versionLabel || "Centinela";
    const date = card.querySelector("time");
    date.dateTime = post.date;
    date.textContent = dateFormat.format(new Date(post.date));
    card.querySelector("h3").textContent = title || post.title;
    card.querySelector(".release-copy p").textContent = post.excerpt || "";
    return card;
  });
  grid.replaceChildren(...next);

  const release = articles.find(post => /^Centinela\s+(\d+(?:\.\d+)+)\b/i.test(post.title));
  if (release) {
    const link = document.querySelector(".field-version");
    link.href = articleUrl(release.file).href;
    link.querySelector("strong").textContent = release.title.match(/^Centinela\s+(\d+(?:\.\d+)+)/i)[1];
  }
})();
