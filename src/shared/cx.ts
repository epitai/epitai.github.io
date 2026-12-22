/** Concatène des classes CSS en ignorant les valeurs vides (false, null, undefined). */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
