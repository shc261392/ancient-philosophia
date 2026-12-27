#!/usr/bin/env node
/**
 * Checks the built site in dist/client: every internal link, asset and #anchor
 * resolves, and the search index exists and may run under the CSP we ship.
 * Run it after `pnpm build` (`pnpm check` does both).
 */
import fs from "node:fs";
import path from "node:path";

const DIST = path.join(import.meta.dirname, "../dist/client");
if (!fs.existsSync(DIST)) {
	console.error("dist/client is missing. Run `pnpm build` first.");
	process.exit(1);
}

const ORIGIN = "https://site.invalid";
const problems = [];
const pages = new Map();
for (const name of fs.readdirSync(DIST, { recursive: true })) {
	if (!name.endsWith(".html")) continue;
	const url = `/${name.split(path.sep).join("/").replace(/index\.html$/, "")}`;
	const html = fs.readFileSync(path.join(DIST, name), "utf8");
	const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
	pages.set(url, { html, ids });
}

let links = 0;
for (const [url, { html }] of pages) {
	for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
		const href = raw.replace(/&(amp|#38);/g, "&");
		// <References> links back from every entry, including ones no paragraph
		// cites, so a missing #cite-N is expected.
		if (href.startsWith("#cite-") || !URL.canParse(href, ORIGIN + url)) continue;
		const target = new URL(href, ORIGIN + url);
		if (target.origin !== ORIGIN) continue;
		links++;
		const pathname = decodeURIComponent(target.pathname);
		const page = pages.get(pathname) ?? pages.get(`${pathname}/`);
		if (!page && !fs.existsSync(path.join(DIST, pathname))) {
			problems.push(`${url} links to missing ${pathname}`);
		} else if (page && target.hash) {
			const id = decodeURIComponent(target.hash.slice(1));
			if (!page.ids.has(id)) problems.push(`${url} links to missing ${pathname}#${id}`);
		}
	}
}

if (!fs.existsSync(path.join(DIST, "_pagefind/pagefind-ui.js")))
	problems.push("search index _pagefind/ is missing (run `pnpm build`, not `astro build`)");
const headers = fs.readFileSync(path.join(DIST, "_headers"), "utf8");
if (!/script-src[^;]*'wasm-unsafe-eval'/.test(headers))
	problems.push("_headers: script-src needs 'wasm-unsafe-eval' or browsers block Pagefind search");

if (problems.length > 0) {
	console.error(problems.join("\n"));
	console.error(`\n${problems.length} problem(s) in the built site.`);
	process.exit(1);
}
console.log(`Built site OK: ${pages.size} pages, ${links} internal links.`);
