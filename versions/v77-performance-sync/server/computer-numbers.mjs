 // Room bot names end in their displayed number, including the older labels
 // with difficulty prefixes and names without a space before the number.
export function nextComputerNumber(seats) {
 const used = new Set();
 for (const seat of seats) {
  if (!seat.ai || seat.tokenHash) continue;
  const match = seat.name?.match(/(?:电脑|人机)\s*(\d+)$/u);
  if (match) used.add(Number(match[1]));
 }
 let number = 1;
 while (used.has(number)) number++;
 return number;
}
