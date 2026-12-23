const fs = require('fs');
const path = require('path');
const helper = {};

// The main script should be called from project root.

const cache = {};
const backupDirectory = path.resolve('.publish-backup');

function getBackupPath(namespace) {
	return path.join(backupDirectory, namespace);
}

function backupFile(namespace, pathfromprojectroot) {
	const filepath = path.resolve(pathfromprojectroot);
	const relativepath = path.relative(process.cwd(), filepath);
	if (relativepath.startsWith('..') || path.isAbsolute(relativepath))
		throw new Error(`Cannot back up a file outside the project: ${pathfromprojectroot}`);

	const backupPath = path.join(getBackupPath(namespace), relativepath);
	if (!fs.existsSync(backupPath)) {
		fs.mkdirSync(path.dirname(backupPath), { recursive: true });
		fs.copyFileSync(filepath, backupPath);
	}
}

helper.readAndCacheFile = function(namespace, pathfromprojectroot, filetype) {
	if (cache[namespace] === undefined) cache[namespace] = {};
	backupFile(namespace, pathfromprojectroot);

	switch (filetype) {
		case 'json':
			cache[namespace][pathfromprojectroot] = fs.readFileSync(pathfromprojectroot);
			return require(`../../${pathfromprojectroot}`);

		case 'md':
		case 'txt':
		case 'd.ts':
			cache[namespace][pathfromprojectroot] = fs.readFileSync(pathfromprojectroot).toString();
			return cache[namespace][pathfromprojectroot];
	}
	return undefined;
};

helper.writeFile = function(pathfromprojectroot, contents) {
	fs.writeFileSync(`./${pathfromprojectroot}`, contents);
};

helper.getBackedUpNamespaces = function() {
	if (!fs.existsSync(backupDirectory)) return [];
	return fs.readdirSync(backupDirectory, { withFileTypes: true })
		.filter(dirent => dirent.isDirectory())
		.map(dirent => dirent.name);
};

helper.restoreFilesFromBackup = function(namespace) {
	const namespaceBackup = getBackupPath(namespace);
	if (!fs.existsSync(namespaceBackup))
		throw new Error(`No publish backup found for "${namespace}".`);

	function restoreDirectory(backupPath) {
		for (const entry of fs.readdirSync(backupPath, { withFileTypes: true })) {
			const backupFilepath = path.join(backupPath, entry.name);
			const relativepath = path.relative(namespaceBackup, backupFilepath);
			const filepath = path.resolve(relativepath);
			if (entry.isDirectory()) {
				restoreDirectory(backupFilepath);
			} else {
				fs.mkdirSync(path.dirname(filepath), { recursive: true });
				fs.copyFileSync(backupFilepath, filepath);
			}
		}
	}

	restoreDirectory(namespaceBackup);
	fs.rmSync(namespaceBackup, { recursive: true });
	if (fs.readdirSync(backupDirectory).length === 0)
		fs.rmdirSync(backupDirectory);
	delete cache[namespace];
};

helper.backupGeneratedFiles = function(namespace) {
	const namespaceBackup = getBackupPath(namespace);
	if (fs.existsSync(namespaceBackup))
		throw new Error(`A publish backup already exists for "${namespace}". Run "npm run publish:rollback -- ${namespace}" before publishing again.`);

	fs.mkdirSync(namespaceBackup, { recursive: true });
	backupFile(namespace, './src/min/data.min.json');
	backupFile(namespace, './src/min/data.min.json.gzip');
};

module.exports = helper