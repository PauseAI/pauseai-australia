export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/australia");
  eleventyConfig.addPassthroughCopy("src/style.css");
  eleventyConfig.addPassthroughCopy("src/fonts");
  eleventyConfig.addPassthroughCopy("src/favicon.png");
  eleventyConfig.addPassthroughCopy("src/consent.css");
  eleventyConfig.addPassthroughCopy("src/consent.js");
  eleventyConfig.addPassthroughCopy("src/payid.js");
  eleventyConfig.addPassthroughCopy("src/admin");
  return { dir: { input: "src", output: "_site" }, markdownTemplateEngine: false };
}
