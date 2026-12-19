import { createContext } from "react";

export const styles = ["paper", "tiles"] as const;
export type Style = (typeof styles)[number];
export const Design = createContext<Style>("paper");
