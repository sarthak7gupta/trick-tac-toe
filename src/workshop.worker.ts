import type { Difficulty } from "./match";
import { computer, type Round, type Seat } from "./workshop";

self.onmessage = ({
  data,
}: MessageEvent<{ round: Round; bot: Seat; difficulty: Difficulty }>) => {
  self.postMessage(computer(data.round, data.bot, data.difficulty));
};
