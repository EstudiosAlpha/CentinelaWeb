// Reuse the publisher's article links, dates and summaries after it rebuilds the index.
(() => {
  const main = document.querySelector("#contenido");
  const articles = main.querySelectorAll(".privacy-layout > article");
  const cover = main.querySelector(".spec-hero");
  const shell = cover.querySelector(".shell");
  const title = shell.querySelector("h1");
  const kicker = shell.querySelector(".eyebrow");
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = new URL("news.css", document.currentScript.src).href;
  document.head.append(sheet);

  cover.className = "news-cover";
  shell.className = "shell";
  kicker.className = "news-kicker";
  shell.replaceChildren(kicker, title);
  cover.replaceChildren(shell);

  const archive = document.createElement("section");
  archive.className = "shell news-releases publisher-archive";
  const heading = document.createElement("h2");
  const labels = { es: "Archivo de noticias", en: "News archive", it: "Archivio delle notizie", fr: "Archives des actualités", pt: "Arquivo de notícias" };
  heading.textContent = labels[document.documentElement.lang] || labels.es;
  archive.append(heading);

  articles.forEach((article, index) => {
    const date = article.querySelector(".eyebrow");
    const headline = article.querySelector("h2");
    const excerpt = headline.nextElementSibling;
    const action = article.querySelector(".button");
    const image = article.querySelector("img");
    const copy = document.createElement("div");
    date.className = "news-meta";
    excerpt.className = "news-excerpt";
    headline.querySelector("a").removeAttribute("style");
    image?.removeAttribute("style");

    if (index === 0) {
      article.className = "news-feature spec-card";
      copy.className = "feature-copy";
      action.className = "button button-primary";
      copy.append(date, headline, excerpt, action);
      const art = document.createElement("div");
      art.className = "news-cover-image publisher-art";
      if (image) art.append(image);
      article.replaceChildren(copy, art);
      shell.append(article);
      return;
    }

    const subheading = document.createElement("h3");
    subheading.append(headline.querySelector("a"));
    copy.append(subheading, excerpt);
    article.className = "spec-card news-entry";
    article.replaceChildren(date, copy);
    if (image) {
      image.className = "news-thumb";
      image.loading = "lazy";
      article.append(image);
    }
    archive.append(article);
  });

  main.replaceChildren(cover);
  if (articles.length > 1) main.append(archive);
})();
