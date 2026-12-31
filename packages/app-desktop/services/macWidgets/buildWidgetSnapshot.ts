import { _ } from '@joplin/lib/locale';
import Note from '@joplin/lib/models/Note';
import { NoteEntity } from '@joplin/lib/services/database/types';
import { substrWithEllipsis } from '@joplin/lib/string-utils';

// Must match `supportedVersion` in mac-widgets/Widgets/Snapshot.swift
const snapshotVersion = 1;

// More than the largest widget can display
const maxItems = 12;
const maxTitleLength = 200;

const noteToItem = (note: NoteEntity) => ({
	id: note.id,
	title: substrWithEllipsis(note.title, 0, maxTitleLength) || _('Untitled'),
	isTodo: !!note.is_todo,
	isCompleted: !!note.todo_completed,
	dueTime: note.is_todo ? note.todo_due : 0,
	updatedTime: note.user_updated_time,
});

const buildWidgetSnapshot = async () => ({
	version: snapshotVersion,
	recentNotes: (await Note.recentReadablePreviews(maxItems)).map(noteToItem),
	todos: (await Note.openTodoReadablePreviews(maxItems)).map(noteToItem),
	// The widgets cannot access the app translations
	labels: {
		recentNotes: _('Recent notes'),
		todos: _('To-dos'),
		newNote: _('New note'),
		newTodo: _('New to-do'),
		noNotes: _('No notes'),
		noTodos: _('No open to-dos'),
	},
});

export default buildWidgetSnapshot;
