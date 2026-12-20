import { createContext, useContext } from "react";
export type WorldUiCtx = { selectedNo: number | null; setSelectedNo: (n: number | null) => void; worldOn: boolean };
export const WorldUi = createContext<WorldUiCtx>({ selectedNo: null, setSelectedNo: () => {}, worldOn: false });
export const useWorldUi = () => useContext(WorldUi);
export function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}
