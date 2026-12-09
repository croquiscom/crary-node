export function extractQueryList(text) {
    return text
        .split('\n')
        .map((str) => str
        .trim()
        .replace(/^query /, '✓query ')
        .replace(/^mutation /, '✓mutation ')
        .replace(/^fragment /, '✓fragment '))
        .join(' ')
        .replace(/✓mutation /g, '\nmutation ')
        .replace(/✓query /g, '\nquery ')
        .replace(/✓fragment /g, '\nfragment ')
        .trim()
        .split('\n')
        .map((query) => query.trim());
}
export const COLORS = {
    RED: '\x1b[31m',
    GREEN: '\x1b[32m',
    BLUE: '\x1b[34m',
    RESET: '\x1b[0m',
};
