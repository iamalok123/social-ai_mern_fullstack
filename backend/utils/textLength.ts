/** X counts every link as 23 characters, and emoji and many non-Latin characters as 2. */
export const calculateTwitterLength = (text: string): number => {
    const links = text.match(/https?:\/\/[^\s]+/gi) ?? [];
    let length = links.length * 23;
    for (const character of text.replace(/https?:\/\/[^\s]+/gi, "")) {
        length += (character.codePointAt(0) ?? 0) <= 4351 ? 1 : 2;
    }
    return length;
};
