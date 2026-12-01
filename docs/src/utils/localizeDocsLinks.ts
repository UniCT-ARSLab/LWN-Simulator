import { dirname, isAbsolute, posix, relative, resolve, sep } from "node:path";

type LinkNode = {
  type: string;
  url?: string;
  name?: string | null;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: LinkNode[];
};

const locales = new Set(["en", "it", "es", "fr", "de"]);
const contentDirectory = resolve("src/content");

/** Resolve documentation links from the source file before static export. */
export function localizeDocsLinks() {
  return (tree: LinkNode, file: { path?: string }) => {
    if (!file.path) return;

    const sourcePath = relative(contentDirectory, file.path);
    const locale = sourcePath.split(sep)[0];
    if (!locales.has(locale) || isAbsolute(sourcePath)) return;

    const directory = dirname(sourcePath).split(sep).join("/");

    function localize(href: string) {
      if (href.startsWith("//")) return href;
      if (href.startsWith("/")) {
        const firstSegment = href.split(/[/?#]/)[1];
        return locales.has(firstSegment) ? href : `/${locale}${href}`;
      }
      if (!href.startsWith("./") && !href.startsWith("../")) return href;

      const suffixIndex = href.search(/[?#]/);
      const pathname = suffixIndex < 0 ? href : href.slice(0, suffixIndex);
      const suffix = suffixIndex < 0 ? "" : href.slice(suffixIndex);
      return posix.resolve("/", directory, pathname) + suffix;
    }

    function visit(node: LinkNode) {
      if ((node.type === "link" || node.type === "definition") && node.url) {
        node.url = localize(node.url);
      }
      if (node.type === "mdxJsxFlowElement" && node.name === "Cards.Card") {
        for (const attribute of node.attributes ?? []) {
          if (attribute.name === "href" && typeof attribute.value === "string") {
            attribute.value = localize(attribute.value);
          }
        }
      }
      node.children?.forEach(visit);
    }

    visit(tree);
  };
}
