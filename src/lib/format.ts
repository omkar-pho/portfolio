// Small formatting helpers shared by the components.

/** 1 -> "01": section and chapter numbers */
export const two = (n: number) => (n < 10 ? "0" : "") + n;

/** the stagger used for things that rise in one after another: --d:0.07s per step */
export const delay = (i: number) => `--d:${(i * 0.07).toFixed(2)}s`;
