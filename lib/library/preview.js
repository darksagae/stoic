/** Vercel currently hosts the student UI only; uploads/admin come later. */
export function isStudentPreview() {
  return process.env.STOIC_UI_PREVIEW === '1' || (process.env.VERCEL === '1' && process.env.STOIC_UI_PREVIEW !== '0');
}
