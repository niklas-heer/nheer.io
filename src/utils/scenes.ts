import type { CollectionEntry } from "astro:content";
import type { ImageMetadata } from "astro";

const artwork = import.meta.glob<ImageMetadata>("../assets/scenes/*.webp", {
    eager: true,
    import: "default",
});

export function scene(name: string) {
    const image = artwork[`../assets/scenes/${name}.webp`];
    if (!image) throw new Error(`Missing pixel art scene: ${name}`);
    return image;
}

export function postScene(post: CollectionEntry<"posts">) {
    if (post.data.scene) return scene(post.data.scene);
    // Older series share art. A draft can be previewed before its illustration exists.
    const title = post.data.title.toLowerCase();
    if (/öfter mal|video|walkthrough/.test(title)) return scene("cinema");
    if (/apfelkorb|mac|terminal|linux|tunlr|windows|ubuntu|vtop/.test(title)) return scene("laptop");
    if (/hugo|jekyll|eleventy|strapdown|wordpress/.test(title)) return scene("blog");
    if (/telegram|twitter/.test(title)) return scene("travel");
    if (/dev\/night|programmieren/.test(title)) return scene("about");
    return scene(post.data.archive ? "archive" : "boats");
}
