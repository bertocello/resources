import { execFileSync, spawnSync } from "node:child_process";
import { lstatSync } from "node:fs";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import validationRules from "./validation-rules.json" with {type: "json"};

/** @typedef {typeof validationRules} ValidationRules */
/** @typedef {keyof ValidationRules} DirsToValidate */

const [baseSha, headSha, candidateDirectory] = process.argv.slice(2);
if (baseSha === undefined || headSha === undefined || candidateDirectory === undefined) {
	console.error("Usage: node validate-content.mjs <base-sha> <head-sha> <candidate-directory>");
	process.exitCode = 2;
} else {
	const candidateRoot = resolve(candidateDirectory);
	const changedFiles = execFileSync(
		"git",
		["diff", "--diff-filter=ACMRT", "--name-only", "-z", baseSha, headSha, "--"],
		{ cwd: candidateRoot, encoding: "utf8" },
	).split("\0").filter(Boolean);


	for (const file of changedFiles) {
		const candidateFile = resolve(candidateRoot, file);
		const relativeFile = relative(candidateRoot, candidateFile);
		if (relativeFile === ".." || relativeFile.startsWith(`..${sep}`) || isAbsolute(relativeFile)) {
			throw new Error(`Changed file path escapes the pull request checkout: ${file}`);
		}


		const folder = /** @type {DirsToValidate} */ (relativeFile.split(sep)[0]);
		if (folder === undefined || !Object.hasOwn(validationRules, folder)) {
			continue;
		}

		const folderRules = validationRules[folder];
		const validator = folderRules?.[/** @type {keyof (ValidationRules[DirsToValidate])} */ (extname(relativeFile))];
		if (validator === undefined) {
			console.error(`No validator configured for ${relativeFile}.`);
			process.exitCode = 1;
			continue;
		}

		if (!lstatSync(candidateFile).isFile()) {
			console.error(`Expected a regular file: ${relativeFile}`);
			process.exitCode = 1;
			continue;
		}

		console.log(`Validating ${relativeFile}`);
		const scriptRoot = import.meta.dirname;
		const result = spawnSync(process.execPath, [resolve(scriptRoot, validator), candidateFile], {
			stdio: "inherit",
		});
		if (result.error !== undefined) {
			throw result.error;
		}
		if (result.status !== 0) {
			process.exitCode = result.status ?? 1;
		}
	}

	if (changedFiles.length === 0) {
		console.log("No added or changed files to validate.");
	}
}
