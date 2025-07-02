export function breakAtHyphen(text: string) {
  return text.replace(/-/g, '\u200B-\u200B');
}
