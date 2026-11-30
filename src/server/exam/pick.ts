import { shuffle } from './shuffle';

/**
 * The questions for one attempt. `seen` lists ids already shown to this browser, oldest first:
 * never-seen questions go first, then the ones seen longest ago. With at least twice as many
 * questions as `count`, an attempt never repeats a question from the previous one.
 */
export function pickQuestions<T extends { id: string }>(questions: readonly T[], count: number, seen: readonly string[] = []): T[] {
    const age = new Map(seen.map((id, position) => [id, position]));
    // Shuffle first: the sort is stable, so never-seen questions stay in random order
    const byAge = shuffle(questions).sort((a, b) => (age.get(a.id) ?? -1) - (age.get(b.id) ?? -1));
    return shuffle(byAge.slice(0, count));
}
