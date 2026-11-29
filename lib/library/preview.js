/** Vercel remains read-only until a persistent storage deployment is configured. */
export function isStudentPreview() {
  return process.env.STOIC_UI_PREVIEW === '1' || (process.env.VERCEL === '1' && process.env.STOIC_UI_PREVIEW !== '0');
}
