// CLI defaults for this project.
// No GPU on this machine: software GL (swangle) is ~20x slower than ANGLE but
// produces identical pictures. Browser is the system Chrome, not Remotion's
// Headless Shell download (remotion.media times out here).
import { Config } from "@remotion/cli/config";

type OpenGlRenderer = "swangle" | "angle" | "egl" | "swiftshader" | "vulkan" | "angle-egl";
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as OpenGlRenderer) || "swangle");
