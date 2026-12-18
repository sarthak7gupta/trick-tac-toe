import { computer, type Round, type Seat } from "./workshop";

self.onmessage = ({ data }: MessageEvent<{ round: Round; bot: Seat }>) => {
  self.postMessage(computer(data.round, data.bot));
};
