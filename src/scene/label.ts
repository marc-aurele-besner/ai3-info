import { CanvasTexture, SRGBColorSpace } from "three";

/** Text on a see-through texture, four times as wide as it is tall. */
export function textTexture(
  text: string,
  font: string,
  /** Centred on a dark plate, or plain and starting at the left edge. */
  style: "plate" | "plain" = "plate",
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    const plate = style === "plate";
    context.font = `600 68px ${font}`;
    if (plate) {
      const width = Math.min(512, context.measureText(text).width + 48);
      context.fillStyle = "#040a1ccc";
      context.beginPath();
      context.roundRect(256 - width / 2, 14, width, 100, 18);
      context.fill();
    }
    context.fillStyle = "#fff";
    context.textAlign = plate ? "center" : "left";
    context.textBaseline = "middle";
    context.fillText(text, plate ? 256 : 8, 68, 480);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
