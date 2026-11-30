/**
 * Types a subtitle in step with a voice line. The position comes from the real time elapsed, not
 * from animation frames: browsers pause those in a hidden or minimised window while the audio keeps
 * playing, which left the text behind.
 */
export function typewriter(el: HTMLElement, text: string, ms: number): { kill: () => void } {
    const start = performance.now();
    let timer: ReturnType<typeof setInterval> | undefined;

    const kill = () => {
        if (timer) clearInterval(timer);
        timer = undefined;
        document.removeEventListener('visibilitychange', update);
    };

    function update() {
        const progress = Math.min(1, (performance.now() - start) / ms);
        el.textContent = text.slice(0, Math.round(text.length * progress));
        if (progress >= 1) kill();
    }

    el.textContent = '';
    // Hidden windows slow timers down (about once a second); the listener catches up at once on return
    timer = setInterval(update, 30);
    document.addEventListener('visibilitychange', update);

    return { kill };
}
