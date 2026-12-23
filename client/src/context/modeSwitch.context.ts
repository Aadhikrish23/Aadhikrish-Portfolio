import { createContext, useContext } from "react";

export const ModeSwitchContext = createContext<() => void>(() => {});

// Flips between the formal site and the terminal, with the glyph-rain curtain.
export const useModeSwitch = () => useContext(ModeSwitchContext);
