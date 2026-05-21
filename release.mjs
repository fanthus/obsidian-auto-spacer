import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

const VALID_BUMPS = new Set(["patch", "minor", "major"]);
const SEMVER = /^\d+\.\d+\.\d+$/;

function printHelp() {
	console.log(`Usage: node release.mjs [options]

Create an Obsidian plugin GitHub release with main.js, manifest.json, and styles.css.

Options:
  --bump <patch|minor|major>  Bump version via npm version before releasing
  --push                      Push commits and tags to origin after release
  --notes <text>              Release notes body
  --notes-file <path>         Read release notes from a file
  --force                     Replace an existing GitHub release for this version
  --dry-run                   Print actions without building or publishing
  --help                      Show this help message

Examples:
  node release.mjs --bump patch --push
  node release.mjs --notes "Fix spacing around punctuation."
  node release.mjs --dry-run
`);
}

function parseArgs(argv) {
	const options = {
		bump: null,
		push: false,
		notes: null,
		notesFile: null,
		force: false,
		dryRun: false,
		help: false,
	};

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		switch (arg) {
			case "--bump":
				options.bump = argv[++i];
				break;
			case "--push":
				options.push = true;
				break;
			case "--notes":
				options.notes = argv[++i];
				break;
			case "--notes-file":
				options.notesFile = argv[++i];
				break;
			case "--force":
				options.force = true;
				break;
			case "--dry-run":
				options.dryRun = true;
				break;
			case "--help":
			case "-h":
				options.help = true;
				break;
			default:
				throw new Error(`Unknown argument: ${arg}`);
		}
	}

	return options;
}

function run(command, { dryRun = false } = {}) {
	console.log(`> ${command}`);
	if (!dryRun) {
		execSync(command, { stdio: "inherit" });
	}
}

function commandExists(command) {
	try {
		execSync(`command -v ${command}`, { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

function readManifest() {
	return JSON.parse(readFileSync("manifest.json", "utf8"));
}

function getReleaseAssets() {
	const assets = ["main.js", "manifest.json"];
	for (const file of assets) {
		if (!existsSync(file)) {
			throw new Error(`Missing ${file}. Build failed or was not run.`);
		}
	}
	if (existsSync("styles.css")) {
		assets.push("styles.css");
	}
	return assets;
}

function getReleaseTarget() {
	try {
		const branch = execSync("git branch --show-current", { encoding: "utf8" }).trim();
		if (branch) {
			return branch;
		}
	} catch {
		// Fall through to commit SHA below.
	}
	return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
}

function tagExists(version) {
	try {
		execSync(`git rev-parse --verify refs/tags/${version}`, { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

function ensureTag(version, options) {
	if (tagExists(version)) {
		return;
	}
	run(`git tag ${version}`, options);
}

function createRelease(version, assetArgs, notesArg, options) {
	if (options.force && releaseExists(version)) {
		run(`gh release delete ${version} --yes`, options);
	}

	ensureTag(version, options);

	if (options.push) {
		const target = getReleaseTarget();
		run(`git push origin ${target}`, options);
		run(`git push origin ${version}`, options);
	}

	run(
		`gh release create ${version} ${assetArgs} --title ${shellQuote(version)} ${notesArg}`,
		options,
	);
}

function releaseExists(version) {
	try {
		execSync(`gh release view ${version}`, { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

function getRepositoryUrl() {
	try {
		const remote = execSync("git remote get-url origin", { encoding: "utf8" }).trim();
		const sshMatch = remote.match(/^git@github\.com:(.+?)(?:\.git)?$/);
		if (sshMatch) {
			return `https://github.com/${sshMatch[1]}`;
		}
		const httpsMatch = remote.match(/^https:\/\/github\.com\/(.+?)(?:\.git)?$/);
		if (httpsMatch) {
			return `https://github.com/${httpsMatch[1]}`;
		}
	} catch {
		// Fall through to origin-only URL below.
	}
	return "origin";
}

function getReleaseUrl(version) {
	const repositoryUrl = getRepositoryUrl();
	if (repositoryUrl === "origin") {
		return `tag/${version} on origin`;
	}
	return `${repositoryUrl}/releases/tag/${version}`;
}

function buildReleaseNotes(options, version, manifest) {
	if (options.notesFile) {
		return readFileSync(options.notesFile, "utf8").trim();
	}
	if (options.notes) {
		return options.notes.trim();
	}
	return [
		`Release ${version}.`,
		"",
		manifest.description ?? "",
	].join("\n").trim();
}

function shellQuote(value) {
	return `'${value.replace(/'/g, `'\\''`)}'`;
}

function ensurePrerequisites(options) {
	if (!commandExists("git")) {
		throw new Error("git is required but was not found in PATH.");
	}
	if (!options.dryRun && !commandExists("gh")) {
		throw new Error("GitHub CLI (gh) is required. Install it and run `gh auth login`.");
	}

	try {
		execSync("gh auth status", { stdio: "ignore" });
	} catch {
		if (!options.dryRun) {
			throw new Error("GitHub CLI is not authenticated. Run `gh auth login`.");
		}
	}
}

function main() {
	const options = parseArgs(process.argv.slice(2));
	if (options.help) {
		printHelp();
		return;
	}

	if (options.bump && !VALID_BUMPS.has(options.bump)) {
		throw new Error(`Invalid bump type: ${options.bump}. Use patch, minor, or major.`);
	}

	ensurePrerequisites(options);

	if (options.bump) {
		run(`npm version ${options.bump} -m "chore: release %s"`, options);
	}

	const manifest = readManifest();
	const version = manifest.version;
	if (!SEMVER.test(version)) {
		throw new Error(`manifest.json version must be x.y.z, got "${version}".`);
	}

	if (releaseExists(version) && !options.force) {
		throw new Error(
			`GitHub release ${version} already exists. Use --force to replace it, or bump the version.`,
		);
	}

	run("npm run build", options);
	const assets = getReleaseAssets();
	const notes = buildReleaseNotes(options, version, manifest);
	const notesArg = `--notes ${shellQuote(notes)}`;
	const assetArgs = assets.map((file) => shellQuote(file)).join(" ");

	createRelease(version, assetArgs, notesArg, options);

	console.log("");
	console.log(`Release ${version} is ready.`);
	console.log(getReleaseUrl(version));
	if (!options.push) {
		console.log("Run with --push to upload commits and tags to origin.");
	}
}

try {
	main();
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	console.error(`Release failed: ${message}`);
	process.exit(1);
}
