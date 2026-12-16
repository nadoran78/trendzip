export function parseDraftCliOptions(args) {
  let outputDirectory = null;
  let keywordId = null;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--keyword-id" || argument.startsWith("--keyword-id=")) {
      if (keywordId !== null) throw new Error("--keyword-id can only be provided once.");
      const value = argument === "--keyword-id" ? args[++index] : argument.slice(13);
      if (!/^[1-9][0-9]*$/.test(value ?? "") || !Number.isSafeInteger(Number(value))) {
        throw new Error("--keyword-id requires a positive integer.");
      }
      keywordId = Number(value);
    } else if (argument.startsWith("-")) {
      throw new Error(`Unknown option: ${argument}`);
    } else if (outputDirectory === null) {
      outputDirectory = argument;
    } else {
      throw new Error("Only one output directory may be provided.");
    }
  }
  return { outputDirectory, keywordId };
}
