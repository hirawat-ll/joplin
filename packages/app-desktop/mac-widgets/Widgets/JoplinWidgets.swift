import SwiftUI
import WidgetKit

private struct QuickCaptureWidget: Widget {
	var body: some WidgetConfiguration {
		StaticConfiguration(kind: "quickCapture", provider: SnapshotProvider()) { entry in
			QuickCaptureView(entry: entry).containerBackground(.background, for: .widget)
		}
		.configurationDisplayName("Quick capture")
		.description("Create a note or a to-do.")
		.supportedFamilies([.systemSmall, .systemMedium])
	}
}

private struct RecentNotesWidget: Widget {
	var body: some WidgetConfiguration {
		StaticConfiguration(kind: "recentNotes", provider: SnapshotProvider()) { entry in
			RecentNotesView(entry: entry).containerBackground(.background, for: .widget)
		}
		.configurationDisplayName("Recent notes")
		.description("Open the notes you changed last.")
		.supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
	}
}

private struct TodosWidget: Widget {
	var body: some WidgetConfiguration {
		StaticConfiguration(kind: "todos", provider: SnapshotProvider()) { entry in
			TodosView(entry: entry).containerBackground(.background, for: .widget)
		}
		.configurationDisplayName("To-dos")
		.description("See your open to-dos, starting with the ones due first.")
		.supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
	}
}

@main
struct JoplinWidgets: WidgetBundle {
	var body: some Widget {
		QuickCaptureWidget()
		RecentNotesWidget()
		TodosWidget()
	}
}
