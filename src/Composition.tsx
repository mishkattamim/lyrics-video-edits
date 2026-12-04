import { Composition } from "remotion";
import { Lyrics, loadChunks } from "./lyrics";
import { fontReady } from "./font";

export const MyComposition = () => {
  return (
    <Composition
      id="Lyrics"
      component={Lyrics}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={300}
      defaultProps={{ chunks: [] }}
      calculateMetadata={async () => {
        await fontReady;
        const chunks = await loadChunks();
        const last = chunks.length ? chunks[chunks.length - 1].end : 10;
        return { props: { chunks }, durationInFrames: Math.ceil((last + 1.5) * 30) };
      }}
    />
  );
};
