// Generates the event voice lines as static files: public/audio/event/<id>.mp3
// Text and voice settings live in src/data/eventScript.json.
//   pnpm audio:event            all lines
//   pnpm audio:event no yes     only those ids
// Uses Microsoft's online "Edge read aloud" voices (unofficial service): the line texts are sent to it.
import { mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { EdgeTTS } from 'node-edge-tts';

const { lines } = JSON.parse(readFileSync('src/data/eventScript.json', 'utf8'));
const outDir = 'public/audio/event';
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(lines);

mkdirSync(outDir, { recursive: true });
let failed = 0;

for (const id of ids) {
    const line = lines[id];
    if (!line) {
        console.error(`No existe la línea "${id}".`);
        failed++;
        continue;
    }
    const target = `${outDir}/${id}.mp3`;
    const temp = `${target}.tmp`;

    for (let attempt = 1; ; attempt++) {
        try {
            const tts = new EdgeTTS({
                voice: line.voice,
                lang: line.voice.slice(0, 5),
                outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
                rate: line.rate,
                pitch: line.pitch,
                timeout: 30000,
            });
            await tts.ttsPromise(line.say ?? line.text, temp);
            const { size } = statSync(temp);
            if (size < 2000) throw new Error(`audio vacío (${size} bytes)`);
            // Only replace a good file with another good file
            renameSync(temp, target);
            console.log(`${id}.mp3  ${(size / 1024).toFixed(0)} KB`);
            break;
        } catch (error) {
            rmSync(temp, { force: true });
            if (attempt >= 3) {
                console.error(`${id}: ${error?.message ?? error}`);
                failed++;
                break;
            }
            await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
        }
    }
}

process.exit(failed ? 1 : 0);
