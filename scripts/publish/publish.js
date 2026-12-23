/**
 * This script should be called from project root.
 * This script should be located in the `scripts/publish` directory of the project root.
 * 
 * Examples:
 *   npm run publish tcg
 *   npm run publish english
 *   npm run publish:rollback -- tcg
 */

const fs = require('fs');
const helper = require('./helper.js');

// The directory names are valid input parameters to this script.
const validNames = fs.readdirSync(__dirname, { withFileTypes: true }).filter(dirent => dirent.isDirectory()).map(dirent => dirent.name);

const args = process.argv.slice(2);

if (args.includes('--rollback')) {
	const requestedNames = args.filter(arg => arg !== '--rollback');
	const rollbackNames = requestedNames.length ? requestedNames : helper.getBackedUpNamespaces();
	if (rollbackNames.length === 0)
		throw new Error('No publish backups found to roll back.');

	for (const name of rollbackNames) {
		if (!validNames.includes(name))
			throw new Error(`Unknown publish package "${name}".`);
		console.log(`Rolling back ${name}...`);
		helper.restoreFilesFromBackup(name);
	}
	console.log('Finished rolling back packages.');
} else {
	const argsArr = args.filter(e => validNames.includes(e));

	for (const topublish of argsArr) {
		console.log(`Publishing ${topublish}...`);
		require(`./${topublish}/index.js`);
	}
	console.log(`Finished publishing packages.`);
}