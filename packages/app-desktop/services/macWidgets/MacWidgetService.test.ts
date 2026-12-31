import { pathExists, readJson, stat } from 'fs-extra';
import { join } from 'path';
import Note from '@joplin/lib/models/Note';
import Folder from '@joplin/lib/models/Folder';
import ItemChange from '@joplin/lib/models/ItemChange';
import Setting from '@joplin/lib/models/Setting';
import { NoteEntity } from '@joplin/lib/services/database/types';
import { createTempDir, setupDatabaseAndSynchronizer, switchClient } from '@joplin/lib/testing/test-utils';
import MacWidgetService from './MacWidgetService';

interface SnapshotItem {
	title: string;
}

describe('MacWidgetService', () => {

	let service: MacWidgetService;
	let snapshotPath: string;
	let reloadCount: number;
	let folderId: string;

	beforeEach(async () => {
		await setupDatabaseAndSynchronizer(1);
		await switchClient(1);
		Setting.setValue('desktopWidgets.enabled', true);
		folderId = (await Folder.save({ title: 'folder' })).id;
		snapshotPath = join(await createTempDir(), 'widgets', 'widgets.json');
		reloadCount = 0;
		service = new MacWidgetService(snapshotPath, async () => { reloadCount++; });
		service.start();
	});

	afterEach(async () => {
		await service.stop();
	});

	const saveNote = (note: NoteEntity) => Note.save({ parent_id: folderId, ...note });

	const processChanges = async () => {
		await ItemChange.waitForAllSaved();
		await service.processAllNow();
	};

	const titles = async (list: 'recentNotes'|'todos') => {
		const snapshot = await readJson(snapshotPath);
		return snapshot[list].map((item: SnapshotItem) => item.title);
	};

	it('should list the most recently updated notes first', async () => {
		await saveNote({ title: 'old', user_updated_time: 1000, user_created_time: 1000 });
		await saveNote({ title: 'new', user_updated_time: 2000, user_created_time: 2000 });
		await processChanges();
		expect(await titles('recentNotes')).toEqual(['new', 'old']);
	});

	it('should list open to-dos by due date, then those without one', async () => {
		await saveNote({ title: 'no date', is_todo: 1 });
		await saveNote({ title: 'later', is_todo: 1, todo_due: 3000 });
		await saveNote({ title: 'sooner', is_todo: 1, todo_due: 2000 });
		await saveNote({ title: 'done', is_todo: 1, todo_due: 1000, todo_completed: 1 });
		await saveNote({ title: 'not a to-do' });
		await processChanges();
		expect(await titles('todos')).toEqual(['sooner', 'later', 'no date']);
	});

	it.each([
		['encrypted', { encryption_applied: 1 }],
		['locked', { is_locked: 1 }],
		['conflicted', { is_conflict: 1 }],
		['deleted', { deleted_time: 1000 }],
	])('should not include %s notes', async (_label, properties) => {
		await saveNote({ title: 'visible', is_todo: 1 });
		const hidden = await saveNote({ title: 'hidden', is_todo: 1 });
		const columns = Object.entries(properties);
		await Note.db().exec(
			`UPDATE notes SET ${columns.map(([name]) => `${name} = ?`).join(', ')} WHERE id = ?`,
			[...columns.map(([, value]) => value), hidden.id],
		);
		await processChanges();
		expect(await titles('recentNotes')).toEqual(['visible']);
		expect(await titles('todos')).toEqual(['visible']);
	});

	it('should reload the widgets only when their content changes', async () => {
		const note = await saveNote({ title: 'one' });
		await processChanges();
		expect(reloadCount).toBe(1);

		await Note.save({ id: note.id, body: 'new body', user_updated_time: note.user_updated_time }, { autoTimestamp: false });
		await processChanges();
		expect(reloadCount).toBe(1);

		await Note.save({ id: note.id, title: 'two' });
		await processChanges();
		expect(reloadCount).toBe(2);
		expect(await titles('recentNotes')).toEqual(['two']);
	});

	it('should delete the snapshot when the setting is turned off', async () => {
		await processChanges();
		expect(await titles('recentNotes')).toEqual([]);
		if (process.platform !== 'win32') expect((await stat(snapshotPath)).mode & 0o777).toBe(0o600);

		Setting.setValue('desktopWidgets.enabled', false);
		Setting.emitScheduledChangeEvent();
		await processChanges();
		expect(await pathExists(snapshotPath)).toBe(false);
	});

});
