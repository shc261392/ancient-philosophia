/**
 * Builds a throwaway copy of the site whose only articles came from
 * new-article.mjs, so the template cannot drift from the content schemas,
 * the citation components, or the routes.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

const REPO = path.join(import.meta.dirname, "..");
const SCRIPT = path.join(import.meta.dirname, "new-article.mjs");
const TITLE = `Example "quoted" title: it's fine`;
const COLLECTIONS = ["civilizations", "languages", "myths", "poems"];
let root;

const run = (...args) =>
	spawnSync(process.execPath, [SCRIPT, "--root", root, ...args], {
		encoding: "utf8",
	});

before(() => {
	root = fs.mkdtempSync(path.join(os.tmpdir(), "new-article-"));
	for (const name of [
		"package.json",
		"tsconfig.json",
		"wrangler.jsonc",
		"scripts/citation-health-summary.json",
	]) {
		fs.cpSync(path.join(REPO, name), path.join(root, name));
	}
	// node_modules is shared, so give this build its own content cache.
	fs.cpSync(
		path.join(REPO, "astro.config.mjs"),
		path.join(root, "base.config.mjs"),
	);
	fs.writeFileSync(
		path.join(root, "astro.config.mjs"),
		'import base from "./base.config.mjs";\nexport default { ...base, cacheDir: "./.cache" };\n',
	);
	const content = path.join(REPO, "src/content");
	fs.cpSync(path.join(REPO, "src"), path.join(root, "src"), {
		recursive: true,
		filter: (source) => !source.startsWith(content + path.sep),
	});
	fs.symlinkSync(
		path.join(REPO, "node_modules"),
		path.join(root, "node_modules"),
		"junction",
	);
});

after(() => fs.rmSync(root, { recursive: true, force: true }));

test("generated articles build and render their citations", () => {
	for (const collection of COLLECTIONS) {
		const result = run(collection, "example", TITLE);
		assert.equal(result.status, 0, result.stderr);
	}

	execFileSync(
		process.execPath,
		[path.join(REPO, "node_modules/astro/bin/astro.mjs"), "build"],
		{ cwd: root, stdio: ["ignore", "ignore", "inherit"] },
	);

	for (const collection of COLLECTIONS) {
		const html = fs.readFileSync(
			path.join(root, "dist/client", collection, "example/index.html"),
			"utf8",
		);
		assert.match(html, /<h1[^>]*>\s*Example (&quot;|&#34;|")quoted/);
		assert.match(html, /href="#ref-1"/);
		assert.match(html, /id="ref-1"/);
	}
});

test("bad input is refused and existing files are kept", () => {
	assert.equal(run("nope", "x", "X").status, 1);
	assert.equal(run("myths", "Bad Slug", "X").status, 1);
	assert.equal(run("myths", "../escape", "X").status, 1);
	assert.equal(run("myths", "no-title").status, 1);
	assert.equal(run("myths", "twice", "One").status, 0);
	assert.match(run("myths", "twice", "Two").stderr, /already exists/);
	assert.match(
		fs.readFileSync(path.join(root, "src/content/myths/twice.mdx"), "utf8"),
		/title: "One"/,
	);
});
