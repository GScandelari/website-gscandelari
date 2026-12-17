const syntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");
const getCmsPosts = require("./_data/cmsPosts.js");

// Pagination only exposes one collection entry per source template, not one
// per generated page — with a single CMS post that's indistinguishable from
// "one per page", but it silently drops every CMS post past the first once
// there's more than one. Building these entries straight from the same data
// pagination itself reads (rather than through collectionApi) sidesteps that
// entirely and always reflects every generated /blog/<slug>/ page.
async function getCmsPostCollectionItems() {
  const posts = await getCmsPosts();
  // English translations get their own page (/en/blog/<slug>/) but don't
  // join the main (Portuguese) blog listing, tag pages, or RSS feed — those
  // stay PT-only for now. Reachable directly, or via a link from the PT page.
  const enBySlug = new Map(posts.filter((post) => post.locale === "en").map((post) => [post.slug, post]));
  return posts
    .filter((post) => post.locale !== "en")
    .map((post) => {
      const en = enBySlug.get(post.slug);
      return {
        url: `/blog/${post.slug}/`,
        date: new Date(post.date),
        data: {
          updated: post.updated,
          title: post.title,
          description: post.description,
          tags: post.tags,
          // Set only when this post has an edited English translation — lets
          // post cards follow the site's PT/EN toggle to the right URL, and
          // show the translated title/description, instead of always
          // showing the Portuguese page and text (see js/i18n.js).
          enUrl: en ? `/en/blog/${post.slug}/` : null,
          enTitle: en ? en.title : null,
          enDescription: en ? en.description : null,
          lang: post.lang,
        },
      };
    });
}

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(syntaxHighlight);

  // Páginas HTML existentes e assets estáticos → _site/
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("js");
  eleventyConfig.addPassthroughCopy("imgs");
  eleventyConfig.addPassthroughCopy("favicon");
  eleventyConfig.addPassthroughCopy("translations");
  eleventyConfig.addPassthroughCopy("carreira.html");
  eleventyConfig.addPassthroughCopy("formacao.html");
  eleventyConfig.addPassthroughCopy("dev-sites.html");
  eleventyConfig.addPassthroughCopy("cms.html");
  eleventyConfig.addPassthroughCopy("404.html");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("llms.txt");
  eleventyConfig.addPassthroughCopy("baixada-maldita");
  eleventyConfig.addPassthroughCopy("game");

  // Não processar HTML/MD de documentação como templates
  eleventyConfig.ignores.add("carreira.html");
  eleventyConfig.ignores.add("formacao.html");
  eleventyConfig.ignores.add("dev-sites.html");
  eleventyConfig.ignores.add("cms.html");
  eleventyConfig.ignores.add("404.html");
  eleventyConfig.ignores.add("baixada-maldita/**");
  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("BLOG-PLANO.md");
  eleventyConfig.ignores.add("METODOLOGIA-IA.md");
  eleventyConfig.ignores.add("to-do.md");
  eleventyConfig.ignores.add("_templates/**");
  eleventyConfig.ignores.add("scripts/**");
  eleventyConfig.ignores.add("node_modules/**");

  // Rede de segurança: nunca processar pastas ocultas (.claude, .github, .vscode etc.)
  // como conteúdo, mesmo que apareçam localmente sem estar no .gitignore.
  eleventyConfig.ignores.add(".*/**");

  eleventyConfig.addFilter("dateDisplay", (date, locale = "pt-BR") => {
    return new Date(date).toLocaleDateString(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  });

  eleventyConfig.addFilter("readingMinutes", (content) => {
    const words = String(content || "").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  });

  eleventyConfig.addFilter("filterByTag", (posts, tag) => {
    if (!tag) return posts || [];
    return (posts || []).filter((post) =>
      (post.data.tags || []).includes(tag)
    );
  });

  eleventyConfig.addFilter("excerpt", (description, limit = 160) => {
    const text = String(description || "");
    if (text.length <= limit) return text;
    return text.slice(0, limit).trimEnd() + "…";
  });

  eleventyConfig.addFilter("isoDate", (date) => {
    return new Date(date).toISOString();
  });

  eleventyConfig.addFilter("absoluteUrl", (path, base) => {
    const root = String(base || "").replace(/\/$/, "");
    const p = String(path || "");
    if (p.startsWith("http")) return p;
    return root + (p.startsWith("/") ? p : "/" + p);
  });

  // Firebase Hosting serve tudo com trailingSlash:false — "/blog/x/" responde
  // 301 para "/blog/x". Toda URL que o site publica (links, canonical,
  // sitemap, og:url) passa por aqui para já sair na forma final.
  eleventyConfig.addFilter("cleanUrl", (url) => {
    const u = String(url || "");
    if (u === "/" || u.endsWith("://") ) return u;
    return u.replace(/\/(?=($|[?#]))/, "");
  });

  eleventyConfig.addFilter("encodeUri", (url) => encodeURI(decodeURI(String(url || ""))));

  eleventyConfig.addFilter("urlencode", (value) => {
    return encodeURIComponent(String(value || ""));
  });

  eleventyConfig.addCollection("posts", async (collectionApi) => {
    const filePosts = collectionApi.getFilteredByGlob("blog/posts/*.md");
    const cmsPosts = await getCmsPostCollectionItems();
    return [...filePosts, ...cmsPosts].sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("postTags", async (collectionApi) => {
    const tags = new Set();
    const filePosts = collectionApi.getFilteredByGlob("blog/posts/*.md");
    const cmsPosts = await getCmsPostCollectionItems();
    [...filePosts, ...cmsPosts].forEach((item) => {
      (item.data.tags || []).forEach((tag) => {
        if (tag && tag !== "posts") tags.add(tag);
      });
    });
    return [...tags].sort((a, b) => a.localeCompare(b, "pt-BR"));
  });

  return {
    dir: {
      input: ".",
      output: "_site",
      includes: "_includes",
      data: "_data",
      layouts: "_includes/layouts",
    },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
