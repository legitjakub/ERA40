import Vision
import CoreImage
import AppKit
let args = CommandLine.arguments
let out = args[1]
let ctx = CIContext()
for path in args.dropFirst(2) {
  let url = URL(fileURLWithPath: path)
  guard let image = CIImage(contentsOf: url, options: [.applyOrientationProperty: true]) else { print("no", path); continue }
  let handler = VNImageRequestHandler(ciImage: image)
  let request = VNGenerateForegroundInstanceMaskRequest()
  do {
    try handler.perform([request])
    guard let r = request.results?.first else { print("none", url.lastPathComponent); continue }
    let buffer = try r.generateMaskedImage(ofInstances: r.allInstances, from: handler, croppedToInstancesExtent: false)
    let cut = CIImage(cvPixelBuffer: buffer)
    let name = url.deletingPathExtension().lastPathComponent
    try ctx.writePNGRepresentation(of: cut, to: URL(fileURLWithPath: out + "/" + name + ".png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    print("ok", name, r.allInstances.count, Int(cut.extent.width), Int(cut.extent.height))
  } catch { print("err", url.lastPathComponent, error) }
}
