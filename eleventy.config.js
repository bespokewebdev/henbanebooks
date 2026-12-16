// Henbane Books: Eleventy build. `npm start` previews, `npm run build` writes _site/.
import { HtmlBasePlugin } from "@11ty/eleventy";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";

export default function (eleventyConfig) {
  eleventyConfig.setNunjucksEnvironmentOptions({ autoescape: true });
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("js");
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("admin");
  eleventyConfig.addPassthroughCopy("content/photos");
  eleventyConfig.addWatchTarget("content/");
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // Book photos in the pages become small WebP thumbnails at build time
  // (sizes set per image with eleventy:widths); originals are never stored twice.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["webp"],
    widths: ["auto"],
    htmlOptions: { imgAttributes: { loading: "lazy", decoding: "async" } },
  });
}

export const config = {
  dir: { input: ".", includes: "_includes", data: "_data", output: "_site" },
  templateFormats: ["njk"],
};
