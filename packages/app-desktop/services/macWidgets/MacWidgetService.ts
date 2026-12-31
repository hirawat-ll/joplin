import { mkdir, remove, rename, writeFile } from 'fs-extra';
import { dirname } from 'path';
import AsyncActionQueue from '@joplin/lib/AsyncActionQueue';
import eventManager, { EventName, ItemChangeEvent } from '@joplin/lib/eventManager';
import { ModelType } from '@joplin/lib/BaseModel';
import Setting from '@joplin/lib/models/Setting';
import Logger from '@joplin/utils/Logger';
import buildWidgetSnapshot from './buildWidgetSnapshot';

const logger = Logger.create('MacWidgetService');

const enabledSettingKey = 'desktopWidgets.enabled';
const updateInterval = 2000;

type ReloadWidgets = ()=> Promise<void>;

interface SettingsChangeEvent {
	keys: string[];
}

// The widgets run in a separate, sandboxed process that cannot access the profile. This service gives
// them a small JSON file to read, and asks macOS to redraw them when it changes.
export default class MacWidgetService {

	private snapshotPath_: string;
	private reloadWidgets_: ReloadWidgets;
	private updateQueue_ = new AsyncActionQueue(updateInterval);
	private lastContent_: string|null = null;

	public constructor(snapshotPath: string, reloadWidgets: ReloadWidgets) {
		this.snapshotPath_ = snapshotPath;
		this.reloadWidgets_ = reloadWidgets;
	}

	public start() {
		eventManager.on(EventName.ItemChange, this.onItemChange_);
		eventManager.on(EventName.SettingsChange, this.onSettingsChange_);
		this.scheduleUpdate_();
	}

	public async stop() {
		eventManager.off(EventName.ItemChange, this.onItemChange_);
		eventManager.off(EventName.SettingsChange, this.onSettingsChange_);
		await this.updateQueue_.reset();
	}

	public async processAllNow() {
		await this.updateQueue_.processAllNow();
	}

	private onItemChange_ = (event: ItemChangeEvent) => {
		if (event.itemType === ModelType.Note) this.scheduleUpdate_();
	};

	private onSettingsChange_ = (event: SettingsChangeEvent) => {
		if (event.keys.includes(enabledSettingKey) || event.keys.includes('locale')) this.scheduleUpdate_();
	};

	private scheduleUpdate_() {
		this.updateQueue_.push(async () => {
			try {
				await this.update_();
			} catch (error) {
				logger.error('Could not update the widgets:', error);
			}
		});
	}

	private async update_() {
		const content = Setting.value(enabledSettingKey) ? JSON.stringify(await buildWidgetSnapshot()) : '';
		if (content === this.lastContent_) return;

		if (content) {
			await this.writeSnapshot_(content);
		} else {
			await remove(this.snapshotPath_);
		}

		this.lastContent_ = content;
		await this.reloadWidgets_();
	}

	private async writeSnapshot_(content: string) {
		await mkdir(dirname(this.snapshotPath_), { recursive: true });
		// Renaming is atomic, so the widgets never read a partially written file.
		const tempPath = `${this.snapshotPath_}.tmp`;
		await writeFile(tempPath, content, { encoding: 'utf8', mode: 0o600 });
		await rename(tempPath, this.snapshotPath_);
	}

}
