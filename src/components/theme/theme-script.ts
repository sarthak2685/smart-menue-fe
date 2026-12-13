/*
 * Kept out of the "use client" module so the root layout (a server component)
 * can inline the string. Runs in <head> before paint: a saved choice is applied
 * immediately, so the page never flashes the wrong theme.
 */
export const THEME_KEY = "sm-theme";

export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
