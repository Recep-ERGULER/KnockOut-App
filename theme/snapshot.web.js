// Web: no snapshot. ThemeContext animates the colours with a short CSS transition instead,
// which keeps the page visible and avoids the optional html2canvas dependency.
/** @returns {Promise<null>} */
export async function captureScreen() { return null; }
export function releaseScreen() {}
