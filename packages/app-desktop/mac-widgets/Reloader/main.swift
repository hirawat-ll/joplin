import Foundation
import WidgetKit

// WidgetKit has no Objective-C or C API that Electron could call, and only accepts reload requests from
// executables of the app that contains the widgets.
WidgetCenter.shared.reloadAllTimelines()

// The request is sent asynchronously. This waits for a reply to a second one, so that both are sent before exiting.
WidgetCenter.shared.getCurrentConfigurations { _ in exit(EXIT_SUCCESS) }
RunLoop.main.run(until: Date(timeIntervalSinceNow: 5))
exit(EXIT_FAILURE)
