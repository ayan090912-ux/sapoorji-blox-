import AVFoundation
import Foundation
import CoreGraphics
import ImageIO

// Run after the Unreal -TownFilm pass. Every frame comes from the game viewport.
let arguments = CommandLine.arguments
guard arguments.count == 3 else { fatalError("Usage: encode Saved/Tour tour.mp4") }
let folder = URL(fileURLWithPath: arguments[1], isDirectory: true)
let output = URL(fileURLWithPath: arguments[2])
let w = 1280, h = 720, fps: Int32 = 24
let writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 6_000_000, AVVideoMaxKeyFrameIntervalKey: 48]
])
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h
])
writer.add(video)
guard writer.startWriting() else {fatalError(writer.error.debugDescription)}
writer.startSession(atSourceTime: .zero)
let colors = CGColorSpace(name: CGColorSpace.sRGB)!
for i in 0..<480 {
    autoreleasepool {
        let file = folder.appendingPathComponent(String(format: "%04d.png", i))
        guard let src = CGImageSourceCreateWithURL(file as CFURL, nil),
              let frame = CGImageSourceCreateImageAtIndex(src, 0, nil), frame.width == w, frame.height == h else {
            fatalError("Bad or missing frame at \(file.path)")
        }
        while !video.isReadyForMoreMediaData {
            guard writer.status == .writing else {fatalError(writer.error.debugDescription)}
            Thread.sleep(forTimeInterval: 0.002)
        }
        var pb: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
        let buffer = pb!
        CVPixelBufferLockBaseAddress(buffer, [])
        let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: w, height: h, bitsPerComponent: 8,
                            bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: colors,
                            bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        ctx.draw(frame, in: CGRect(x: 0, y: 0, width: w, height: h))
        CVPixelBufferUnlockBaseAddress(buffer, [])
        guard adaptor.append(buffer,withPresentationTime: CMTime(value: Int64(i), timescale: fps)) else {
            fatalError(writer.error.debugDescription)
        }
    }
}
video.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting {done.signal()}
done.wait()
guard writer.status == .completed else {fatalError(writer.error.debugDescription)}
print("Recorded 480 frames at 24 fps")
