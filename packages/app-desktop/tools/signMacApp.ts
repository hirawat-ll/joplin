import { sign, SignOptions } from '@electron/osx-sign';
import { signMacWidgets } from './signMacWidgets';

// electron-builder ignores Contents/PlugIns when signing, and the widgets need their own entitlements since,
// unlike the app, they must be sandboxed. Nested code has to be signed before the app that contains it.
export default async (options: SignOptions) => {
	if (!options.identity) {
		console.info('No signing identity - skipping macOS code signing');
		return;
	}

	const signingArgs = ['--sign', options.identity];
	if (options.identity !== '-') signingArgs.push('--timestamp');
	if (options.keychain) signingArgs.push('--keychain', options.keychain);

	await signMacWidgets(options.app, signingArgs);
	await sign(options);
};
