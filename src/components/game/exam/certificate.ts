// Certificate of the exam, drawn as a plain SVG string: a few KB, no images, no fonts to download.
// It is built in the browser from the player's name and score; nothing is stored or sent anywhere.

export const NAME_MAX = 28;

const esc = (text: string) =>
    text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** Keeps the name short and free of control characters. */
export const cleanName = (raw: string) =>
    raw
        .replace(/[\u0000-\u001f\u007f<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, NAME_MAX);

interface CertificateData {
    name: string;
    correct: number;
    total: number;
    /** Already formatted for the visitor's own language */
    date: string;
}

const DISPLAY = "'Arial Black','Impact','Segoe UI',system-ui,sans-serif";
const BODY = "'Segoe UI',system-ui,-apple-system,Arial,sans-serif";

export function buildCertificate({ name, correct, total, date }: CertificateData): string {
    const who = esc(cleanName(name) || 'Estudiante panteril');
    // Long names shrink instead of overflowing the frame
    const nameSize = who.length > 22 ? 56 : who.length > 16 ? 70 : 88;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850" role="img" aria-label="Certificado de aprobación: ${who}, ${correct} de ${total}">
<defs><pattern id="d" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.6" fill="#180917" opacity=".12"/></pattern></defs>
<rect width="1200" height="850" fill="#fffdf6"/>
<rect width="1200" height="850" fill="url(#d)"/>
<rect x="34" y="34" width="1132" height="782" fill="none" stroke="#180917" stroke-width="10"/>
<rect x="58" y="58" width="1084" height="734" fill="none" stroke="#ff007f" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round"/>
<path d="M34 34h300l-60 70H34z" fill="#00e5ff" stroke="#180917" stroke-width="8"/>
<path d="M1166 816H866l60-70h240z" fill="#ffee00" stroke="#180917" stroke-width="8"/>
<text x="600" y="150" text-anchor="middle" font-family="${DISPLAY}" font-size="30" letter-spacing="9" fill="#ff007f">EL EXAMEN</text>
<text x="600" y="250" text-anchor="middle" font-family="${DISPLAY}" font-size="84" fill="#180917">CERTIFICADO</text>
<text x="600" y="312" text-anchor="middle" font-family="${DISPLAY}" font-size="36" letter-spacing="6" fill="#180917">DE APROBACIÓN</text>
<text x="600" y="395" text-anchor="middle" font-family="${BODY}" font-size="26" font-weight="600" fill="#180917" opacity=".75">Se otorga a</text>
<text x="600" y="${480 + (88 - nameSize) / 4}" text-anchor="middle" font-family="${DISPLAY}" font-size="${nameSize}" fill="#0070ff" stroke="#180917" stroke-width="1.5" paint-order="stroke">${who}</text>
<path d="M230 508h740" stroke="#180917" stroke-width="5" stroke-linecap="round"/>
<text x="600" y="568" text-anchor="middle" font-family="${BODY}" font-size="27" font-weight="600" fill="#180917">por rendir y aprobar el examen final del posgrado panteril</text>
<text x="600" y="608" text-anchor="middle" font-family="${BODY}" font-size="27" font-weight="600" fill="#180917">de ShuraHiwa, con una nota de</text>
<text x="600" y="690" text-anchor="middle" font-family="${DISPLAY}" font-size="64" fill="#ff007f">${correct}/${total}</text>
<text x="600" y="734" text-anchor="middle" font-family="${BODY}" font-size="22" font-style="italic" fill="#180917" opacity=".8">Que la Rosa de Guadalupe te ilumine y te acompañe.</text>
<text x="110" y="778" font-family="${BODY}" font-size="22" font-weight="700" fill="#180917">${esc(date)}</text>
<g transform="translate(1030 640) rotate(12)">
<circle cx="6" cy="8" r="86" fill="#180917"/>
<circle r="86" fill="#ff007f" stroke="#180917" stroke-width="8"/>
<circle r="66" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="14 9"/>
<text y="22" text-anchor="middle" font-family="${DISPLAY}" font-size="64" fill="#fff">A+</text>
</g>
</svg>`;
}

const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
};

const fileSlug = (name: string) =>
    cleanName(name)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase() || 'estudiante';

export function downloadSvg(svg: string, name: string) {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    triggerDownload(url, `certificado-${fileSlug(name)}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** PNG copy, for sites that do not accept SVG: drawn from the same SVG on demand. */
export async function downloadPng(svg: string, name: string, opts: { width?: number; height?: number; prefix?: string } = {}) {
    const img = new Image();
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('svg_render'));
        img.src = src;
    });
    const canvas = document.createElement('canvas');
    canvas.width = opts.width ?? 1800;
    canvas.height = opts.height ?? 1275;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('png');
    const url = URL.createObjectURL(blob);
    triggerDownload(url, opts.prefix ? `${opts.prefix}.png` : `certificado-${fileSlug(name)}.png`);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
