import { bot, type State } from "./engine";
import type { Difficulty } from "./match";

self.onmessage = ({
  data,
}: MessageEvent<{ state: State; difficulty: Difficulty }>) => {
  self.postMessage(bot(data.state, data.difficulty));
};
