// Voice for the event. Order of preference, and none of them can block the experience:
//   1. pre-generated audio:  /audio/event/<id>.mp3, then .wav
//   2. the browser's own speech synthesis
//   3. silence, with the subtitle timed as if it were read aloud
// Browsers only allow sound after a user gesture, so the first call must come from a click.

const MUTE_KEY = 'evento_voz_silenciada';
const EXTENSIONS = ['mp3', 'wav'] as const;

export interface VoiceHandle {
    /** Resolves when the line has finished, was stopped, or could not be played. */
    done: Promise<void>;
    stop: () => void;
}

/** Lines already downloaded, as blob URLs: playing them needs no network, wherever the visitor is. */
const preloaded = new Map<string, string>();
const loading = new Map<string, Promise<void>>();

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

/** Skips the download for people who asked to save data or are on a very slow link. */
const shouldPreload = (): boolean => {
    const net = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    if (net?.saveData) return false;
    return !(net?.effectiveType && /^(slow-2g|2g)$/.test(net.effectiveType));
};

/**
 * Downloads voice lines in the background, one at a time and at low priority, so they never compete
 * with the page itself. Failing is fine: `speak` then streams the file (or falls back) as usual.
 */
export function preloadVoice(ids: string[]): void {
    if (typeof window === 'undefined' || !shouldPreload()) return;
    const run = async () => {
        for (const id of ids) {
            if (preloaded.has(id)) continue;
            let job = loading.get(id);
            if (!job) {
                job = fetch(`/audio/event/${id}.mp3`, { priority: 'low' } as RequestInit)
                    .then(async (res) => {
                        if (res.ok) preloaded.set(id, URL.createObjectURL(await res.blob()));
                    })
                    .catch(() => {})
                    .finally(() => loading.delete(id));
                loading.set(id, job);
            }
            await job;
        }
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (idle) idle(run, { timeout: 3000 });
    else setTimeout(run, 800);
}

let active: VoiceHandle | null = null;
let current: HTMLAudioElement | null = null;

export const isVoiceMuted = (): boolean => {
    try {
        return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
        return false;
    }
};

export const setVoiceMuted = (muted: boolean) => {
    // Muting only removes the sound: the line keeps its timing, so it cannot be used to skip
    if (current) current.muted = muted;
    if (muted && typeof window !== 'undefined') window.speechSynthesis?.cancel();
    try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
        /* storage unavailable: the choice just won't persist */
    }
};

export const stopVoice = () => {
    active?.stop();
    active = null;
};

/** Reading time used when there is no audio to measure. */
const estimateMs = (text: string) => Math.max(1800, text.length * 62);

export function speak(id: string, text: string, onDuration?: (ms: number) => void): VoiceHandle {
    stopVoice();

    let finished = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let audio: HTMLAudioElement | null = null;
    let resolveDone: () => void = () => {};
    const done = new Promise<void>((resolve) => (resolveDone = resolve));

    let watchdog: ReturnType<typeof setTimeout> | undefined;
    /** Ends the line if the audio stalls and never reports that it finished. */
    const guard = (ms: number) => {
        if (watchdog) clearTimeout(watchdog);
        watchdog = setTimeout(() => {
            audio?.pause();
            finish();
        }, ms);
    };

    const finish = () => {
        if (finished) return;
        finished = true;
        if (timer) clearTimeout(timer);
        if (watchdog) clearTimeout(watchdog);
        resolveDone();
    };

    const silent = () => {
        const ms = estimateMs(text);
        onDuration?.(ms);
        timer = setTimeout(finish, ms);
    };

    const synth = () => {
        if (watchdog) clearTimeout(watchdog);
        if (isVoiceMuted()) return silent();
        const synthesis = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
        if (!synthesis) return silent();
        try {
            synthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            const voices = synthesis.getVoices();
            const voice = voices.find((v) => /es[-_]MX/i.test(v.lang)) || voices.find((v) => /^es/i.test(v.lang));
            if (voice) utterance.voice = voice;
            utterance.lang = voice?.lang || 'es-MX';
            // Muting cancels speech and fires these: the timer below ends the line instead
            const ended = () => {
                if (!isVoiceMuted()) finish();
            };
            utterance.onend = ended;
            utterance.onerror = ended;
            onDuration?.(estimateMs(text));
            synthesis.speak(utterance);
            // Some browsers never fire onend for blocked speech
            timer = setTimeout(finish, estimateMs(text) + 4000);
        } catch {
            silent();
        }
    };

    const handle: VoiceHandle = {
        done,
        stop: () => {
            audio?.pause();
            try {
                window.speechSynthesis?.cancel();
            } catch {
                /* nothing to cancel */
            }
            finish();
        },
    };
    active = handle;

    let attempt = 0;
    const tryNext = () => {
        if (finished) return;
        if (attempt >= EXTENSIONS.length) return synth();
        const ext = EXTENSIONS[attempt++];
        const el = new Audio((ext === 'mp3' && preloaded.get(id)) || `/audio/event/${id}.${ext}`);
        audio = el;
        current = el;
        el.muted = isVoiceMuted();
        guard(estimateMs(text) + 10000);
        el.preload = 'auto';
        el.onloadedmetadata = () => {
            if (!Number.isFinite(el.duration)) return;
            onDuration?.(el.duration * 1000);
            guard(el.duration * 1000 + 6000);
        };
        el.onended = finish;
        el.onerror = tryNext;
        el.play().catch(() => {
            // Not a missing file: the browser refused to play (no gesture yet). Fall back, never hang.
            if (!finished && el.error == null) synth();
        });
    };
    tryNext();

    return handle;
}
