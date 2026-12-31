import WidgetKit

struct SnapshotEntry: TimelineEntry {
	let date: Date
	let snapshot: Snapshot?
}

struct SnapshotProvider: TimelineProvider {
	func placeholder(in context: Context) -> SnapshotEntry {
		SnapshotEntry(date: .now, snapshot: nil)
	}

	func getSnapshot(in context: Context, completion: @escaping (SnapshotEntry) -> Void) {
		completion(SnapshotEntry(date: .now, snapshot: .load()))
	}

	func getTimeline(in context: Context, completion: @escaping (Timeline<SnapshotEntry>) -> Void) {
		let entries = Self.entries(snapshot: .load(), now: .now)
		completion(Timeline(entries: entries, policy: .atEnd))
	}

	// Joplin reloads the widgets when the notes change. The entries below are for what changes with time only:
	// to-dos becoming overdue, and dates being displayed differently on the next day.
	static func entries(snapshot: Snapshot?, now: Date) -> [SnapshotEntry] {
		let calendar = Calendar.current
		let midnight = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now))!
		let dueDates = (snapshot?.todos ?? []).compactMap(\.dueDate).filter { $0 > now && $0 < midnight }
		let dates = Set(dueDates + [now, midnight]).sorted()
		return dates.map { SnapshotEntry(date: $0, snapshot: snapshot) }
	}
}
