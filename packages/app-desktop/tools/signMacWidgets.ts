import { join } from 'path';
import execa = require('execa');

export const widgetBundlePath = (appPath: string) => join(appPath, 'Contents', 'PlugIns', 'JoplinWidgets.appex');

export const signMacWidgets = async (appPath: string, signingArgs: string[]) => {
	await execa('codesign', [
		'--force',
		'--options', 'runtime',
		'--entitlements', join(__dirname, '..', 'mac-widgets', 'Widgets', 'Widgets.entitlements'),
		...signingArgs,
		widgetBundlePath(appPath),
	], { stdio: 'inherit' });
};
