import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

const handle = delayRender("Loading Outfit Black");

export const fontReady: Promise<void> = new FontFace(
  "Outfit",
  `url(${staticFile("fonts/Outfit-Black.ttf")})`,
  { weight: "900" }
)
  .load()
  .then((face) => {
    document.fonts.add(face);
    continueRender(handle);
  })
  .catch((err) => cancelRender(err));
