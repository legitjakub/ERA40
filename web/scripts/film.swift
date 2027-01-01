// Cuts a stock film for the web: no sound, H.264 with a chosen bitrate, and
// its first frame as a poster. macOS only, no ffmpeg needed.
//   swiftc -O scripts/film.swift -o /tmp/film
//   /tmp/film in.mp4 out.mp4 <width> <height> <start s> <length s> <kbit/s> [poster.jpg|-] [swing] [at=0.5]
// `at` is the part of a taller film that stays: 0 its top, 1 its bottom.
// `swing` plays the cut forwards and back, so a slow pan loops without a jump.
import AVFoundation
import AppKit

let a = CommandLine.arguments
guard a.count >= 8 else { print("film in out width height start length kbit [poster|-] [swing] [at=0.5]"); exit(1) }
let (width, height, start, length, kbit) = (Int(a[3])!, Int(a[4])!, Double(a[5])!, Double(a[6])!, Int(a[7])!)
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1])), out = URL(fileURLWithPath: a[2])
let part = a.last { $0.hasPrefix("at=") }.flatMap { Double($0.dropFirst(3)) } ?? 0.5
let done = DispatchSemaphore(value: 0)
var held: [Any] = [] // the reader has to outlive the task that starts it
Task {
  let track = try await asset.loadTracks(withMediaType: .video)[0]
  let size = try await track.load(.naturalSize), rate = try await track.load(.nominalFrameRate)
  let time = { (s: Double) in CMTime(seconds: s, preferredTimescale: 600) }
  let scale = max(Double(width) / size.width, Double(height) / size.height)
  let layer = AVMutableVideoCompositionLayerInstruction(assetTrack: track)
  layer.setTransform(CGAffineTransform(scaleX: scale, y: scale).concatenating(CGAffineTransform(translationX: (Double(width) - size.width * scale) / 2, y: (Double(height) - size.height * scale) * part)), at: .zero)
  let whole = AVMutableVideoCompositionInstruction()
  whole.timeRange = CMTimeRange(start: .zero, duration: try await asset.load(.duration))
  whole.layerInstructions = [layer]
  let composition = AVMutableVideoComposition()
  composition.renderSize = CGSize(width: width, height: height)
  composition.frameDuration = CMTime(value: 1, timescale: CMTimeScale(min(30, rate.rounded())))
  composition.instructions = [whole]

  let reader = try AVAssetReader(asset: asset)
  reader.timeRange = CMTimeRange(start: time(start), duration: time(length))
  let frames = AVAssetReaderVideoCompositionOutput(videoTracks: [track], videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange])
  frames.videoComposition = composition
  reader.add(frames)
  try? FileManager.default.removeItem(at: out)
  let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
  writer.shouldOptimizeForNetworkUse = true
  let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: kbit * 1000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalDurationKey: 2],
  ])
  writer.add(input)
  held = [reader, writer]
  reader.startReading(); writer.startWriting()
  writer.startSession(atSourceTime: time(start))
  let queue = DispatchQueue(label: "film"), swing = a.contains("swing"), step = composition.frameDuration
  var kept: [CMSampleBuffer] = [], back = 0
  input.requestMediaDataWhenReady(on: queue) {
    while input.isReadyForMoreMediaData {
      if let frame = frames.copyNextSampleBuffer() { input.append(frame); if swing { kept.append(frame) } }
      else if kept.count - 2 - back > 0 {
        let frame = kept[kept.count - 2 - back]
        back += 1
        var timing = CMSampleTimingInfo(duration: step, presentationTimeStamp: kept.last!.presentationTimeStamp + CMTimeMultiply(step, multiplier: Int32(back)), decodeTimeStamp: .invalid)
        var copy: CMSampleBuffer?
        CMSampleBufferCreateCopyWithNewTiming(allocator: nil, sampleBuffer: frame, sampleTimingEntryCount: 1, sampleTimingArray: &timing, sampleBufferOut: &copy)
        input.append(copy!)
      } else { input.markAsFinished(); writer.finishWriting { done.signal() }; return }
    }
  }
}
done.wait()
if a.count > 8, a[8] != "-" {
  let still = AVAssetImageGenerator(asset: AVURLAsset(url: out))
  still.requestedTimeToleranceBefore = .zero; still.requestedTimeToleranceAfter = .zero
  let image = try still.copyCGImage(at: .zero, actualTime: nil)
  try NSBitmapImageRep(cgImage: image).representation(using: .jpeg, properties: [.compressionFactor: 0.82])!.write(to: URL(fileURLWithPath: a[8]))
}
