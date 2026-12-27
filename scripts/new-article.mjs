#!/usr/bin/env node
/**
 * Create a new article with valid frontmatter and the citation blocks in place.
 *
 *   pnpm new:article <collection> <slug> "<title>"
 *   pnpm new:article myths nergal "Nergal"
 *
 * Collections: civilizations, languages, myths, poems. Never overwrites a file.
 * The fields mirror the schemas in src/content.config.ts;
 * scripts/new-article.test.mjs builds one article of each kind to prove it.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const FRONTMATTER = {
	civilizations: {
		period: "Bronze Age",
		region: "Mesopotamia",
		dateRange: "c. 2000–1500 BCE",
		relatedLanguages: [],
	},
	languages: {
		family: "TODO",
		script: "TODO",
		period: "TODO",
		difficulty: "intermediate",
		materialRichness: "moderate",
		pronunciation: "reconstructed",
		relatedCivilizations: [],
	},
	myths: {
		category: "myth",
		tradition: "TODO",
		period: "TODO",
		relatedCivilizations: [],
	},
	poems: {
		category: "hymn",
		tradition: "TODO",
		language: "TODO",
		period: "TODO",
		condition: "complete",
		relatedCivilizations: [],
	},
};

const BODY = `
import Ref from '../../components/Ref.astro';
import References from '../../components/References.astro';
import Cited from '../../components/Cited.astro';

## Overview

<Cited status="red">
TODO: write one paragraph per Cited block. Use green when the sources say it directly, yellow when it is derived from them, red when it still needs a source.<Ref id={1} />
</Cited>

## Learning Resources

- TODO

<References references={[
  { id: 1, text: "TODO: Author, Title (Year) — why it is relevant" },
]} />
`;

const USAGE = `Usage: pnpm new:article <${Object.keys(FRONTMATTER).join("|")}> <slug> "<title>"`;

function fail(message) {
	console.error(`${message}\n${USAGE}`);
	process.exit(1);
}

let parsed;
try {
	parsed = parseArgs({
		allowPositionals: true,
		options: {
			root: { type: "string" },
			help: { type: "boolean", short: "h" },
		},
	});
} catch (error) {
	fail(error.message);
}
if (parsed.values.help) {
	console.log(USAGE);
	process.exit(0);
}

const [collection, slug, title, ...extra] = parsed.positionals;
if (!Object.hasOwn(FRONTMATTER, collection ?? ""))
	fail(`Unknown collection: ${collection ?? "(none)"}`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? ""))
	fail("The slug must be lowercase letters, digits and single hyphens.");
if (!title?.trim()) fail("A title is required.");
if (extra.length > 0) fail("Put the title in quotes.");

const root = parsed.values.root ?? path.join(import.meta.dirname, "..");
const relative = path.join("src/content", collection, `${slug}.mdx`);
const file = path.join(root, relative);
const fields = {
	title: title.trim(),
	description: "TODO: one sentence, used for search engines and cards.",
	...FRONTMATTER[collection],
	tags: [],
	sortOrder: 100,
};
// JSON strings and arrays are valid YAML, and handle quotes in titles.
const yaml = Object.entries(fields)
	.map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
	.join("\n");

fs.mkdirSync(path.dirname(file), { recursive: true });
try {
	fs.writeFileSync(file, `---\n${yaml}\n---\n${BODY}`, { flag: "wx" });
} catch (error) {
	if (error.code !== "EEXIST") throw error;
	fail(`${relative} already exists.`);
}
console.log(`Created ${relative}
Page:  /${collection}/${slug}/
Next:  replace every TODO, then run: pnpm check`);
