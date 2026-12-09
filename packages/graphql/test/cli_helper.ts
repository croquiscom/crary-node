import { vi } from 'vitest';

export const fixture = (name: string) => `${import.meta.dirname}/cli/fixtures/${name}`;

/** runs fn and returns what it printed with console.log, without the color codes */
export async function captureLog(fn: () => Promise<unknown>) {
  const lines: string[] = [];
  const spy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    lines.push(args.join(' '));
  });
  try {
    await fn();
  } finally {
    spy.mockRestore();
  }
  // biome-ignore lint/suspicious/noControlCharactersInRegex: strips ANSI color codes
  return lines.join('\n').replace(/\x1b\[\d+m/g, '');
}
