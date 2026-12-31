import SwiftUI
import WidgetKit

private func rowCount(_ family: WidgetFamily) -> Int {
	family == .systemLarge ? 11 : 4
}

private struct Header: View {
	let title: String
	let symbol: String
	let newItemLabel: String
	let newItemUrl: URL
	@Environment(\.widgetFamily) private var family

	var body: some View {
		HStack(spacing: 6) {
			Image(systemName: symbol).foregroundStyle(.blue)
			Text(title).lineLimit(1)
			Spacer(minLength: 0)
			// Links are not supported in small widgets
			if family != .systemSmall {
				Link(destination: newItemUrl) {
					Image(systemName: "plus.circle.fill").foregroundStyle(.blue)
				}
				.accessibilityLabel(newItemLabel)
			}
		}
		.font(.headline)
	}
}

private struct Message: View {
	let text: String

	var body: some View {
		Text(text)
			.font(.callout)
			.foregroundStyle(.secondary)
			.multilineTextAlignment(.center)
			.frame(maxWidth: .infinity, maxHeight: .infinity)
	}
}

private struct ItemList<Detail: View>: View {
	let items: [NoteItem]?
	let emptyMessage: String
	@ViewBuilder let detail: (NoteItem) -> Detail
	@Environment(\.widgetFamily) private var family

	var body: some View {
		if let items, !items.isEmpty {
			VStack(alignment: .leading, spacing: 8) {
				ForEach(items.prefix(rowCount(family))) { item in
					Link(destination: item.url) { row(item) }
				}
			}
			Spacer(minLength: 0)
		} else if items != nil {
			Message(text: emptyMessage)
		} else {
			Message(text: "Turn on widgets in Joplin, under Settings > Application")
		}
	}

	private func row(_ item: NoteItem) -> some View {
		HStack(spacing: 6) {
			if item.isTodo {
				Image(systemName: item.isCompleted ? "checkmark.square" : "square")
					.foregroundStyle(.secondary)
			}
			Text(item.title).lineLimit(1).privacySensitive()
			if family != .systemSmall {
				Spacer(minLength: 8)
				detail(item)
					.font(.caption)
					.lineLimit(1)
					.layoutPriority(1)
			}
		}
		.font(.callout)
	}
}

private struct ShortDate: View {
	let date: Date
	let now: Date

	var body: some View {
		if Calendar.current.isDate(date, inSameDayAs: now) {
			Text(date, format: .dateTime.hour().minute())
		} else {
			Text(date, format: .dateTime.day().month(.abbreviated))
		}
	}
}

struct RecentNotesView: View {
	let entry: SnapshotEntry
	private var labels: Labels { entry.snapshot?.labels ?? Labels() }

	var body: some View {
		VStack(alignment: .leading, spacing: 10) {
			Header(title: labels.recentNotes, symbol: "doc.text", newItemLabel: labels.newNote, newItemUrl: CallbackUrl.newNote)
			ItemList(items: entry.snapshot?.recentNotes, emptyMessage: labels.noNotes) { item in
				ShortDate(date: item.updatedDate, now: entry.date).foregroundStyle(.secondary)
			}
		}
		.widgetURL(entry.snapshot?.recentNotes.first?.url)
	}
}

struct TodosView: View {
	let entry: SnapshotEntry
	private var labels: Labels { entry.snapshot?.labels ?? Labels() }

	var body: some View {
		VStack(alignment: .leading, spacing: 10) {
			Header(title: labels.todos, symbol: "checklist", newItemLabel: labels.newTodo, newItemUrl: CallbackUrl.newTodo)
			ItemList(items: entry.snapshot?.todos, emptyMessage: labels.noTodos) { item in
				if let dueDate = item.dueDate {
					ShortDate(date: dueDate, now: entry.date)
						.foregroundStyle(dueDate <= entry.date ? Color.red : Color.secondary)
				}
			}
		}
		.widgetURL(entry.snapshot?.todos.first?.url)
	}
}

struct QuickCaptureView: View {
	let entry: SnapshotEntry
	@Environment(\.widgetFamily) private var family
	private var labels: Labels { entry.snapshot?.labels ?? Labels() }

	var body: some View {
		HStack(spacing: 12) {
			button(labels.newNote, symbol: "square.and.pencil", url: CallbackUrl.newNote)
			if family != .systemSmall {
				button(labels.newTodo, symbol: "checkmark.square", url: CallbackUrl.newTodo)
			}
		}
		.widgetURL(CallbackUrl.newNote)
	}

	private func button(_ label: String, symbol: String, url: URL) -> some View {
		Link(destination: url) {
			VStack(spacing: 8) {
				Image(systemName: symbol).font(.title)
				Text(label).font(.headline).multilineTextAlignment(.center)
			}
			.foregroundStyle(.blue)
			.frame(maxWidth: .infinity, maxHeight: .infinity)
			.background(Color.blue.opacity(0.12), in: RoundedRectangle(cornerRadius: 12))
		}
	}
}
