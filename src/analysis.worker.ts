import { analyze, decodeReplay } from "./review";

self.onmessage = ({ data }: MessageEvent<string>) => {
  const game = decodeReplay(data);
  self.postMessage(game ? analyze(game) : null);
};
