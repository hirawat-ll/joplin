import { homedir } from 'os';
import { join } from 'path';
import { pathExists } from 'fs-extra';
import execa = require('execa');
import shim from '@joplin/lib/shim';
import Setting from '@joplin/lib/models/Setting';
import MacWidgetService from './MacWidgetService';

const startMacWidgetService = async () => {
	// There is a single snapshot for all the instances, and it belongs to the main one.
	if (!shim.isMac() || Setting.value('altInstanceId')) return;

	// The widgets are only part of the packaged app
	const reloaderPath = join(process.resourcesPath, '..', 'MacOS', 'JoplinWidgetReloader');
	if (!await pathExists(reloaderPath)) return;

	// Must match the entitlement in mac-widgets/Widgets/Widgets.entitlements
	const snapshotPath = join(homedir(), 'Library', 'Application Support', 'net.cozic.joplin-desktop', 'widgets.json');

	new MacWidgetService(snapshotPath, async () => {
		await execa(reloaderPath, [], { timeout: 10_000 });
	}).start();
};

export default startMacWidgetService;
