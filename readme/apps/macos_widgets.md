# macOS widgets

On macOS 14 or later, the desktop application includes widgets that can be added to the desktop or to the Notification Center:

- **Quick capture**: create a note or a to-do in the current notebook. The small version only creates notes.
- **Recent notes**: the notes that were changed last. Click a note to open it.
- **To-dos**: your open to-dos, starting with the ones that are due first. Due dates that have passed are displayed in red.

In the small version of "Recent notes" and "To-dos", clicking anywhere opens the first item, since macOS doesn't support several links in small widgets.

## Adding a widget

1. In Joplin, open the [Configuration screen](https://github.com/laurent22/joplin/blob/dev/readme/apps/config_screen.md), select "Application", and turn on "Share notes with the macOS widgets". This is not needed for "Quick capture".
2. Right-click the desktop, select "Edit Widgets", and search for "Joplin".

The widgets are updated when your notes change, while Joplin is running.

## Privacy

The widgets cannot access your notes directly. When the setting is turned on, Joplin saves the titles, dates and IDs of up to 12 recent notes and 12 to-dos, unencrypted, to `~/Library/Application Support/net.cozic.joplin-desktop/widgets.json`, which only your user account can read. The content of your notes is never included, and neither are encrypted and locked notes. The file is deleted when you turn the setting off.
