import * as Manip from "expo-image-manipulator";

const { ImageManipulator, SaveFormat } = Manip;

export const CARD_RATIO = 8 / 5; // width / height of the card frame
const MAX_WIDTH = 1200;          // saved size is 1200 x 750

// Center-crops the photo to the card ratio, then resizes it to an exact size.
export async function fitToCard(uri, srcW, srcH) {
  let cropW, cropH, originX, originY;

  if (srcW / srcH > CARD_RATIO) {
    // too wide: trim the sides
    cropH = srcH;
    cropW = Math.floor(srcH * CARD_RATIO);
    originX = Math.floor((srcW - cropW) / 2);
    originY = 0;
  } else {
    // too tall: trim the top and bottom
    cropW = srcW;
    cropH = Math.floor(srcW / CARD_RATIO);
    originX = 0;
    originY = Math.floor((srcH - cropH) / 2);
  }

  const outW = Math.min(MAX_WIDTH, cropW);
  const outH = Math.round(outW / CARD_RATIO);
  const crop = { originX, originY, width: cropW, height: cropH };

  // Newer API (context based)
  if (ImageManipulator && typeof ImageManipulator.manipulate === "function") {
    const ctx = ImageManipulator.manipulate(uri);
    ctx.crop(crop);
    ctx.resize({ width: outW, height: outH });
    const rendered = await ctx.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
    return saved.uri;
  }

  // Older API fallback
  const saved = await Manip.manipulateAsync(
    uri,
    [{ crop }, { resize: { width: outW, height: outH } }],
    { compress: 0.85, format: SaveFormat.JPEG }
  );
  return saved.uri;
}