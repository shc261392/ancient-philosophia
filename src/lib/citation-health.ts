/**
 * Citation health data, written by `scripts/citation-health-evaluator.py`.
 *
 * Import the committed `citation-health-summary.json`, never
 * `citation-health-report.json`: the full report is gitignored, so importing it
 * builds on the machine that ran the evaluator and nowhere else.
 */
import data from "../../scripts/citation-health-summary.json";

export type FileHealth = (typeof data.files)[number];

export const { meta, summary, files } = data;

/** Look up one article, e.g. `getFileHealth("civilizations", "sumer")`. */
export function getFileHealth(
	collection: string,
	slug: string,
): FileHealth | undefined {
	return files.find((f) => f.file === `${collection}/${slug}.mdx`);
}
