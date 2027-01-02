/**
 * @file Finds the lines in the output of a program, which comes in pieces.
 */

/**
 * Makes a function that takes the pieces of one stream.
 * @param onLine - Gets each line that is complete and not empty.
 * @returns The function that takes the next piece.
 */
export function watchLines(
  onLine: (line: string) => void,
): (chunk: string) => void {
  let rest = '';

  return (chunk) => {
    // A program also goes back with \r, to write over the same line.
    const lines = `${rest}${chunk}`.split(/[\r\n]/);

    // The last one can continue in the next piece.
    rest = lines.pop() ?? '';

    for (const line of lines) {
      if (line.trim() !== '') {
        onLine(line);
      }
    }
  };
}
