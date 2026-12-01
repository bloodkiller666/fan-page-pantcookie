'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { MdArrowBack, MdCheck, MdClose, MdDownload, MdRefresh } from 'react-icons/md';
import { useGameSounds } from '../../../hooks/useGameSounds';
import { speak, stopVoice } from '../../../lib/eventVoice';
import script from '../../../data/eventScript.json';
import { buildBadge } from './badge';
import { NAME_MAX, buildCertificate, cleanName, downloadPng, downloadSvg } from './certificate';
import type { ExamAnswers, ExamQuestion, ExamResult } from './types';

interface ExamSheetProps {
    questions: ExamQuestion[];
    answers: ExamAnswers;
    result: ExamResult;
    onReplay: () => void;
    onExit: () => void;
}

/** Target length of the grading animation, however many questions there are. */
const TARGET_SECONDS = 9;

const Check = () => (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" stroke="#0070ff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" aria-label="correcta">
        <path pathLength={1} strokeDasharray={1} strokeDashoffset={1} d="M8 34 L25 51 L57 11" />
    </svg>
);

const Cross = () => (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" stroke="#ff007f" strokeWidth="8" strokeLinecap="round" aria-label="incorrecta">
        <path pathLength={1} strokeDasharray={1} strokeDashoffset={1} d="M12 12 L52 52" />
        <path pathLength={1} strokeDasharray={1} strokeDashoffset={1} d="M52 12 L12 52" />
    </svg>
);

/**
 * The exam paper: rows are marked one by one with a check or a cross, then the verdict is
 * stamped on the sheet. The buttons appear after the verdict has been read out.
 */
export default function ExamSheet({ questions, answers, result, onReplay, onExit }: ExamSheetProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const noteRef = useRef<HTMLSpanElement>(null);
    const [finished, setFinished] = useState(false);
    const sounds = useGameSounds();
    const soundsRef = useRef(sounds);
    soundsRef.current = sounds;

    const [name, setName] = useState('');
    const [pngFailed, setPngFailed] = useState(false);
    // Picked once, so they do not change while the player reads
    const [failNote] = useState(() => script.failNotes[Math.floor(Math.random() * script.failNotes.length)]);
    const [dateLabel] = useState(() => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }));

    const byId = new Map(result.results.map((r) => [r.id, r]));
    const missed = questions.filter((q) => byId.get(q.id)?.correct === false);
    const certificate = useMemo(
        () => buildCertificate({ name, correct: result.correctCount, total: result.total, date: dateLabel }),
        [name, result, dateLabel]
    );
    const badge = useMemo(() => buildBadge({ correct: result.correctCount, total: result.total }), [result]);
    const [badgeFailed, setBadgeFailed] = useState(false);
    const textOf = (q: ExamQuestion, ids: string[]) => ids.map((id) => q.options.find((o) => o.id === id)?.text).filter(Boolean) as string[];
    const passed = result.passed;
    const note = `${result.correctCount}/${result.total}`;

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const mm = gsap.matchMedia();
        let alive = true;
        const announce = () => {
            const id = passed ? 'examPass' : 'examFail';
            speak(id, script.lines[id].text).done.then(() => {
                if (alive) setFinished(true);
            });
        };

        const showEverything = () => {
            gsap.set(root.querySelectorAll('.mark'), { opacity: 1 });
            gsap.set(root.querySelectorAll('.mark path'), { strokeDashoffset: 0 });
            gsap.set('.stamp', { opacity: 1, scale: 1, rotate: -12 });
            if (noteRef.current) noteRef.current.textContent = note;
            announce();
        };

        mm.add('(prefers-reduced-motion: reduce)', showEverything);

        mm.add('(prefers-reduced-motion: no-preference)', () => {
            const rows = gsap.utils.toArray<HTMLElement>('.sheet-row', root);
            const gap = Math.min(1, Math.max(0.35, TARGET_SECONDS / Math.max(1, rows.length)));
            const tl = gsap.timeline({ delay: 0.6 });

            rows.forEach((row) => {
                const ok = row.dataset.ok === '1';
                const mark = row.querySelector('.mark');
                const strokes = row.querySelectorAll('.mark path');
                tl.to(row, { backgroundColor: 'rgba(255, 238, 0, 0.5)', duration: 0.12 }, `>+${(gap * 0.25).toFixed(2)}`)
                    .set(mark, { opacity: 1 })
                    .fromTo(
                        strokes,
                        { strokeDashoffset: 1 },
                        {
                            strokeDashoffset: 0,
                            duration: 0.3,
                            ease: 'power2.out',
                            stagger: 0.1,
                            onStart: () => (ok ? soundsRef.current.playCorrect() : soundsRef.current.playIncorrect()),
                        }
                    );
                if (!ok) tl.to(row, { x: 7, duration: 0.05, repeat: 5, yoyo: true, ease: 'sine.inOut' }, '<');
                tl.to(row, { backgroundColor: 'rgba(255, 238, 0, 0)', duration: 0.25 }, `>+${(gap * 0.3).toFixed(2)}`);
            });

            // Total on the note box, then the stamp slams down
            const proxy = { n: 0 };
            tl.to(proxy, {
                n: result.correctCount,
                duration: 0.5,
                ease: 'none',
                onUpdate: () => {
                    if (noteRef.current) noteRef.current.textContent = `${Math.round(proxy.n)}/${result.total}`;
                },
            }, '>+0.2');
            tl.fromTo(
                '.stamp',
                { scale: 3.4, rotate: -34, opacity: 0 },
                {
                    scale: 1,
                    rotate: -12,
                    opacity: 1,
                    duration: 0.32,
                    ease: 'expo.in',
                    onComplete: () => {
                        gsap.fromTo(root, { x: -9 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.25)' });
                        if (passed) soundsRef.current.playVictory();
                        else soundsRef.current.playIncorrect();
                        announce();
                    },
                }
            );

            return () => {
                tl.kill();
            };
        });

        return () => {
            alive = false;
            mm.revert();
            stopVoice();
        };
        // The sheet is rebuilt for each result
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [result]);

    return (
        <div className="mx-auto w-full max-w-3xl">
            <div
                ref={rootRef}
                className="relative overflow-hidden border-[3px] border-[var(--ink)] bg-[#fffdf6] text-[#180917] shadow-[10px_10px_0_var(--shadow)] [--line:#180917]"
                style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 35px, rgba(0,112,255,0.13) 35px 36px)', backgroundPosition: '0 8.5rem' }}
            >
                {/* notebook margin */}
                <span aria-hidden className="absolute bottom-0 left-9 top-0 sm:left-12 w-[2px] bg-[#ff007f]/45" />

                <header className="relative flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-[var(--ink)] bg-[#fffdf6] pb-4 pl-12 pr-4 pt-5 sm:gap-6 sm:pl-16 sm:pr-6 sm:pt-6">
                    <div>
                        <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] font-bold uppercase leading-none">{script.ui.examTitle}</h2>
                        <p className="mt-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.1em]">
                            Nombre: <span className="inline-block w-28 border-b-[3px] sm:w-40 border-dotted border-[var(--ink)]" aria-hidden /> <span className="sr-only">anónimo</span>
                        </p>
                    </div>
                    <div className="border-[3px] border-[var(--ink)] bg-white px-5 py-2 text-center">
                        <p className="font-display text-xs font-bold uppercase tracking-[0.14em]">Nota</p>
                        <p className="score mt-1 min-w-[5ch] text-xl" aria-live="polite">
                            <span ref={noteRef}>–/–</span>
                        </p>
                    </div>
                </header>

                <ol className="relative">
                    {questions.map((q, i) => {
                        const r = byId.get(q.id);
                        const ok = !!r?.correct;
                        const picked = (answers[q.id] ?? []).map((id) => q.options.find((o) => o.id === id)?.text).filter(Boolean);
                        return (
                            <li key={q.id} data-ok={ok ? '1' : '0'} className="sheet-row flex items-center gap-3 border-b border-[#180917]/15 py-3 pl-12 pr-3 sm:gap-4 sm:pl-16 sm:pr-4">
                                <span className="score absolute left-1 w-8 text-center sm:left-3 text-[0.55rem] text-[#ff007f]">{i + 1}</span>
                                <div className="min-w-0 flex-1">
                                    <p className="break-words font-display text-base font-bold leading-snug">{q.text.replace(/^EJEMPLO\.\s*/, '')}</p>
                                    <p className="mt-1 break-words text-base font-semibold text-[#180917]/75">
                                        <span className="sr-only">{script.ui.yourAnswer}: </span>
                                        {picked.length ? picked.join(' · ') : <span className="italic opacity-70">{script.ui.noAnswer}</span>}
                                    </p>
                                </div>
                                <span className="mark h-9 w-9 shrink-0 opacity-0 sm:h-12 sm:w-12">{ok ? <Check /> : <Cross />}</span>
                            </li>
                        );
                    })}
                </ol>

                {/* Verdict stamp */}
                <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center" aria-live="polite">
                    <div
                        className={`stamp border-[6px] border-double sm:border-[8px] px-5 py-2 font-display text-[clamp(1.9rem,9vw,5rem)] sm:px-8 sm:py-3 font-bold uppercase leading-none tracking-[0.04em] opacity-0 mix-blend-multiply ${passed ? 'border-[#0070ff] text-[#0070ff]' : 'border-[#ff007f] text-[#ff007f]'}`}
                    >
                        {passed ? script.ui.passed : script.ui.failed}
                    </div>
                </div>
                <div className="h-36 sm:h-40" aria-hidden />
            </div>

            {finished && (
                <div className="mt-8 space-y-8">
                    {passed ? (
                        <section aria-labelledby="cert-title" className="border-[3px] border-[var(--line)] bg-[var(--surface)] p-4 shadow-[7px_7px_0_var(--shadow)] sm:p-6">
                            <h3 id="cert-title" className="font-display text-2xl font-bold uppercase leading-none">{script.ui.certTitle}</h3>
                            <p className="mt-3 text-base font-semibold">{script.ui.certIntro}</p>
                            <label className="mt-4 block">
                                <span className="font-display text-sm font-bold uppercase tracking-[0.1em]">{script.ui.certName}</span>
                                <input
                                    type="text"
                                    value={name}
                                    maxLength={NAME_MAX}
                                    autoComplete="off"
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder={script.ui.certNamePlaceholder}
                                    className="mt-2 block min-h-12 w-full border-[3px] border-[var(--line)] bg-white px-4 text-lg font-semibold text-[#180917] outline-none focus:border-[var(--pink)]"
                                />
                            </label>
                            {/* An <img> keeps the SVG inert and light: it is a few KB of text */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(certificate)}
                                alt={'Certificado de aprobación de ' + (cleanName(name) || 'estudiante panteril') + ', nota ' + note}
                                width={1200}
                                height={850}
                                className="mt-5 h-auto w-full border-[3px] border-[var(--line)] bg-white"
                            />
                            <div className="mt-5 flex flex-wrap gap-3">
                                <button type="button" onClick={() => downloadSvg(certificate, name)} className="btn btn--yellow !min-h-12 !px-5 !py-3">
                                    <MdDownload className="text-2xl" aria-hidden />
                                    {script.ui.certSvg}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => downloadPng(certificate, name).then(() => setPngFailed(false)).catch(() => setPngFailed(true))}
                                    className="btn btn--ghost !min-h-12 !px-5 !py-3"
                                >
                                    <MdDownload className="text-2xl" aria-hidden />
                                    {script.ui.certPng}
                                </button>
                            </div>
                            {pngFailed && <p role="alert" className="mt-3 text-base font-semibold text-[var(--pink)]">{script.ui.certError}</p>}
                        </section>
                    ) : (
                        <section aria-labelledby="badge-title" className="border-[3px] border-[var(--line)] bg-[var(--surface)] p-4 shadow-[7px_7px_0_var(--shadow)] sm:p-6">
                            <h3 id="badge-title" className="font-display text-2xl font-bold uppercase leading-none">{script.ui.badgeTitle}</h3>
                            <p className="mt-3 border-[3px] border-[var(--line)] bg-[var(--yellow)] p-3 text-base font-semibold leading-snug text-[#180917]">
                                <span className="block font-display text-xs font-bold uppercase tracking-[0.12em]">{script.ui.failTitle}</span>
                                {failNote}
                            </p>
                            {/* Shown as SVG (light, sharp); the download is a real PNG made from it */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(badge)}
                                alt={'Insignia: Estudiante de Kinder, nota ' + note}
                                width={1000}
                                height={1000}
                                className="mx-auto mt-5 h-auto w-full max-w-sm"
                            />
                            <div className="mt-5 flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={() => downloadPng(badge, '', { width: 1000, height: 1000, prefix: 'insignia-estudiante-de-kinder' }).then(() => setBadgeFailed(false)).catch(() => setBadgeFailed(true))}
                                    className="btn btn--yellow !min-h-12 !px-5 !py-3"
                                >
                                    <MdDownload className="text-2xl" aria-hidden />
                                    {script.ui.badgePng}
                                </button>
                            </div>
                            {badgeFailed && <p role="alert" className="mt-3 text-base font-semibold text-[var(--pink)]">{script.ui.certError}</p>}
                        </section>
                    )}

                    <section aria-labelledby="review-title">
                        <h3 id="review-title" className="font-display text-2xl font-bold uppercase leading-none">{script.ui.reviewTitle}</h3>
                        {missed.length === 0 ? (
                            <p className="mt-3 text-lg font-semibold">{script.ui.reviewPerfect}</p>
                        ) : (
                            <ol className="mt-4 space-y-4">
                                {missed.map((q) => {
                                    const r = byId.get(q.id);
                                    const mine = textOf(q, r?.picked ?? []);
                                    const right = textOf(q, r?.answer ?? []);
                                    return (
                                        <li key={q.id} className="border-[3px] border-[var(--line)] bg-[var(--surface)] p-4 shadow-[5px_5px_0_var(--shadow)]">
                                            <p className="break-words font-display text-base font-bold leading-snug">{q.text.replace(/^EJEMPLO\.\s*/, '')}</p>
                                            <p className="mt-3 flex items-start gap-2 break-words text-base font-semibold text-[var(--pink)]">
                                                <MdClose className="mt-0.5 shrink-0 text-xl" aria-hidden />
                                                <span>
                                                    <span className="sr-only">{script.ui.yourAnswerShort}: </span>
                                                    {mine.length ? <s>{mine.join(' · ')}</s> : <i>{script.ui.noAnswer}</i>}
                                                </span>
                                            </p>
                                            <p className="mt-2 flex items-start gap-2 break-words text-base font-bold text-[var(--blue,#0070ff)]">
                                                <MdCheck className="mt-0.5 shrink-0 text-xl" aria-hidden />
                                                <span>
                                                    <span className="sr-only">{script.ui.correctAnswer}: </span>
                                                    {right.join(' · ')}
                                                </span>
                                            </p>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </section>
                </div>
            )}

            <div className="mt-8 flex min-h-[4.5rem] flex-wrap items-center justify-center gap-4">
                {finished && (
                    <>
                        <button type="button" autoFocus onClick={onReplay} className="btn btn--yellow !px-8 !py-4 !text-lg">
                            <MdRefresh className="text-2xl" aria-hidden />
                            {script.ui.again}
                        </button>
                        <button type="button" onClick={onExit} className="btn btn--ghost !py-4">
                            <MdArrowBack className="text-2xl" aria-hidden />
                            {script.ui.backToGames}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
