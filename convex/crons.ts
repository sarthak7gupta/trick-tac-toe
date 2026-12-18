import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("expire inactive rooms", { minutes: 1 }, internal.rooms.cleanup);
export default crons;
