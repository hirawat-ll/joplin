import { chmod, mkdir, readFile, writeFile } from 'fs-extra';
import { join } from 'path';
import execa = require('execa');
import { Arch } from 'electron-builder';
import type { AfterPackContext } from 'electron-builder';
import { signMacWidgets, widgetBundlePath } from './signMacWidgets';

const sourceDir = join(__dirname, '..', 'mac-widgets');

const compile = async (arch: string, outputPath: string, args: string[]) => {
	await execa('xcrun', ['swiftc', '-O', '-target', `${arch}-apple-macos14.0`, '-o', outputPath, ...args], { stdio: 'inherit' });
	await chmod(outputPath, 0o755);
};

// Adds the widgets to the app before electron-builder signs it. This doesn't use an Xcode project because
// the command line tools, which are already required to build the native modules, are sufficient.
export default async (context: AfterPackContext) => {
	if (context.electronPlatformName !== 'darwin') return;

	const appInfo = context.packager.appInfo;
	const appPath = join(context.appOutDir, `${appInfo.productFilename}.app`);
	const arch = context.arch === Arch.arm64 ? 'arm64' : 'x86_64';

	const widgetContentsPath = join(widgetBundlePath(appPath), 'Contents');
	const widgetSourceDir = join(sourceDir, 'Widgets');
	await mkdir(join(widgetContentsPath, 'MacOS'), { recursive: true });

	const infoPlist = await readFile(join(widgetSourceDir, 'Info.plist'), 'utf8');
	await writeFile(join(widgetContentsPath, 'Info.plist'), infoPlist.replace(/APP_VERSION/g, appInfo.version));

	console.info(`Building the macOS widgets for ${arch}...`);

	await Promise.all([
		compile(arch, join(widgetContentsPath, 'MacOS', 'JoplinWidgets'), [
			'-parse-as-library',
			'-application-extension',
			'-Xlinker', '-e', '-Xlinker', '_NSExtensionMain',
			...['JoplinWidgets', 'Snapshot', 'SnapshotProvider', 'Views'].map(name => join(widgetSourceDir, `${name}.swift`)),
		]),
		compile(arch, join(appPath, 'Contents', 'MacOS', 'JoplinWidgetReloader'), [
			join(sourceDir, 'Reloader', 'main.swift'),
		]),
	]);

	// Replaced by signMacApp.ts when there is a signing identity
	await signMacWidgets(appPath, ['--sign', '-']);
};
