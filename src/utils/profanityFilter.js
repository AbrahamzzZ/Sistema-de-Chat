import { createFilter } from 'spanishguard';

const filter = createFilter();

/**
 * Censura el texto e indica si tenía lenguaje ofensivo.
 * @returns {{ text: string, hasProfanity: boolean }}
 */
export function moderateText(text) {
    const { isClean } = filter.check(text);
    return isClean
        ? { text, hasProfanity: false }
        : { text: filter.clean(text), hasProfanity: true };
}
