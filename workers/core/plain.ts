// TSC shows no emoji anywhere. Old notices, messages and posts keep theirs in the database; they are left out on the way out.
const EMOJI = /[ \t]?(?:[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50\u2B55\u231A\u231B\u23E9-\u23FA](?:\uFE0F|\u200D(?=[\u{1F000}-\u{1FAFF}\u2600-\u27BF]))?)+/gu;
export const noEmoji = (s: string) => s.replace(EMOJI, "");
/** For a title or a notification: also no space left at the front. */
export const plainText = (s: string) => noEmoji(s).trim();
