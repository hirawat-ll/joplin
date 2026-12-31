import Foundation

struct NoteItem: Decodable, Identifiable {
	let id: String
	let title: String
	let isTodo: Bool
	let isCompleted: Bool
	let dueTime: Double
	let updatedTime: Double

	var dueDate: Date? { dueTime > 0 ? Date(timeIntervalSince1970: dueTime / 1000) : nil }
	var updatedDate: Date { Date(timeIntervalSince1970: updatedTime / 1000) }
	var url: URL { CallbackUrl.openNote(id: id) }
}

struct Labels: Decodable {
	var recentNotes = "Recent notes"
	var todos = "To-dos"
	var newNote = "New note"
	var newTodo = "New to-do"
	var noNotes = "No notes"
	var noTodos = "No open to-dos"
}

// Written by services/macWidgets/buildWidgetSnapshot.ts
struct Snapshot: Decodable {
	static let supportedVersion = 1

	let version: Int
	let recentNotes: [NoteItem]
	let todos: [NoteItem]
	let labels: Labels

	static func load() -> Snapshot? {
		// In a sandboxed process, the usual functions return the container directory instead of the home directory.
		guard let homePath = getpwuid(getuid())?.pointee.pw_dir else { return nil }
		let url = URL(fileURLWithPath: String(cString: homePath))
			.appendingPathComponent("Library/Application Support/net.cozic.joplin-desktop/widgets.json")
		guard let data = try? Data(contentsOf: url) else { return nil }
		return decode(data)
	}

	static func decode(_ data: Data) -> Snapshot? {
		guard let snapshot = try? JSONDecoder().decode(Snapshot.self, from: data) else { return nil }
		return snapshot.version == supportedVersion ? snapshot : nil
	}
}

enum CallbackUrl {
	static let newNote = build("createNote", [])
	static let newTodo = build("createNote", [URLQueryItem(name: "is_todo", value: "1")])

	static func openNote(id: String) -> URL {
		build("openNote", [URLQueryItem(name: "id", value: id)])
	}

	private static func build(_ command: String, _ queryItems: [URLQueryItem]) -> URL {
		var components = URLComponents()
		components.scheme = "joplin"
		components.host = "x-callback-url"
		components.path = "/\(command)"
		// Joplin only recognises the URL if it includes a "?"
		components.queryItems = queryItems
		return components.url!
	}
}
