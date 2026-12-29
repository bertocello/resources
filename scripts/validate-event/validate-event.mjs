import { validate } from "jsonschema";
import { readFileSync } from "node:fs";
import eventSchema from "./event.schema.json" with { type: "json" };

const [filePath] = process.argv.slice(2);

if (process.argv.length !== 3 || filePath === undefined) {
	console.error("Usage: node validate-event.mjs <file>");
	process.exitCode = 2;
} else {
	try {
		const event = JSON.parse(readFileSync(filePath, "utf8"));
		const result = validate(event, eventSchema);

		if (!result.valid) {
			for (const error of result.errors) {
				console.error(error.toString());
			}
			process.exitCode = 1;
		} else {
			console.log("Event is valid.");
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Unable to validate event: ${message}`);
		process.exitCode = 1;
	}
}