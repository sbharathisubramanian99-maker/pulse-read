// The app moved from the first, long link to a shorter one. (On localhost: the two test servers.)
const local = location.hostname === 'localhost';
export const OLD = local ? 'http://localhost:8111' : 'https://sbharathisubramanian99-maker.github.io', NEW = local ? 'http://localhost:8121' : 'https://pulse-read.github.io', NAME = 'pulse-read.github.io';
export const atOld = location.origin === OLD, atNew = location.origin === NEW;
