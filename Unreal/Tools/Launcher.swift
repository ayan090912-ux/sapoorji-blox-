import AppKit
import Foundation

// A small Finder front end. The same script does all provisioning for Terminal users.
let application = NSApplication.shared
application.setActivationPolicy(.regular)
let folder = Bundle.main.bundleURL.deletingLastPathComponent()
let file = folder.appendingPathComponent("Play Shukhobrishti.command")
let dir = folder.appendingPathComponent("Saved/Logs", isDirectory: true)
let log = dir.appendingPathComponent("Launcher.log")
let progress = NSProgressIndicator(frame:NSRect(x:24,y:25,width:422,height:14))
progress.isIndeterminate = true
progress.style = .bar
let window = NSWindow(contentRect: NSRect(x:0,y:0,width:470,height:146), styleMask:[.titled], backing:.buffered, defer:false)
window.title = "Shukhobrishti"
window.center()
let headline = NSTextField(labelWithString:"Opening New Town")
headline.font = .boldSystemFont(ofSize:21)
headline.frame = NSRect(x:24,y:95,width:422,height:28)
let detail = NSTextField(wrappingLabelWithString:"Checking Unreal and Metal. The first build may take several minutes.")
detail.frame = NSRect(x:24,y:47,width:422,height:40)
window.contentView?.addSubview(headline)
window.contentView?.addSubview(detail)
window.contentView?.addSubview(progress)
window.makeKeyAndOrderFront(nil)
application.activate(ignoringOtherApps:true)
progress.startAnimation(nil)
func report(_ reason:String) {
    let alert = NSAlert()
    alert.messageText = "New Town could not start"
    alert.informativeText = reason
    alert.addButton(withTitle:"Close")
    if FileManager.default.fileExists(atPath: log.path) {alert.addButton(withTitle:"Show log")}
    if alert.runModal() == .alertSecondButtonReturn {
        NSWorkspace.shared.activateFileViewerSelecting([log])
    }
    application.terminate(nil)
}
let task = Process()
task.executableURL = URL(fileURLWithPath:"/bin/zsh")
task.currentDirectoryURL = folder
task.arguments = [file.path]
var environment = ProcessInfo.processInfo.environment
environment["PATH"] = "/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin"
task.environment = environment
do {
    guard FileManager.default.fileExists(atPath:file.path) else {
        throw NSError(domain:"NewTown",code:1,userInfo:[NSLocalizedDescriptionKey:"Keep Play New Town.app beside Play Shukhobrishti.command in the extracted Unreal folder."])
    }
    try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
    try Data().write(to:log)
    let output = try FileHandle(forWritingTo:log)
    task.standardOutput = output
    task.standardError = output
    try task.run()
    _ = Timer.scheduledTimer(withTimeInterval:0.4,repeats:true) { timer in
        let text = (try? String(contentsOf:log,encoding:.utf8)) ?? ""
        if text.contains("Opening the game.") {
            detail.stringValue = "Loading the district. When the game appears, click inside the window and use WASD to walk."
        }
        guard !task.isRunning else {return}
        timer.invalidate()
        if task.terminationStatus == 0 { application.terminate(nil) }
        else { report(String(text.suffix(540))) }
    }
    application.run()
} catch { report(error.localizedDescription) }
