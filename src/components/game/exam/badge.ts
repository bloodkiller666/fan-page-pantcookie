// Consolation badge for a failed attempt: "Estudiante de Kinder", drawn as an SVG with stickers.
// The page shows it as SVG; the download is a real PNG rendered from the same drawing.

const DISPLAY = "'Arial Black','Impact','Segoe UI',system-ui,sans-serif";

interface BadgeData {
    correct: number;
    total: number;
}

const star = (x: number, y: number, s: number, r: number, fill: string) =>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0-50 14-16 50-14 22 8 32 44 0 24-32 44-22 8-50-14-14-16Z" fill="#180917" transform="translate(5 6)"/><path d="M0-50 14-16 50-14 22 8 32 44 0 24-32 44-22 8-50-14-14-16Z" fill="${fill}" stroke="#180917" stroke-width="7" stroke-linejoin="round"/></g>`;

export function buildBadge({ correct, total }: BadgeData): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="Insignia: Estudiante de Kinder, ${correct} de ${total}">
<!-- medal -->
<circle cx="510" cy="512" r="330" fill="#180917"/>
<circle cx="500" cy="500" r="330" fill="#ff007f" stroke="#180917" stroke-width="12"/>
<circle cx="500" cy="500" r="292" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="22 16"/>
<circle cx="500" cy="500" r="262" fill="#ffee00" stroke="#180917" stroke-width="10"/>
<!-- ABC block -->
<g transform="translate(500 372) rotate(-6)">
<rect x="-98" y="-74" width="196" height="148" fill="#180917" transform="translate(7 8)"/>
<rect x="-98" y="-74" width="196" height="148" fill="#00e5ff" stroke="#180917" stroke-width="9"/>
<text y="30" text-anchor="middle" font-family="${DISPLAY}" font-size="80" fill="#180917">ABC</text>
</g>
<!-- ribbon -->
<g transform="rotate(-4 500 600)">
<path d="M170 540h660v160H170z" fill="#180917" transform="translate(8 9)"/>
<path d="M170 540h660v160H170z" fill="#fffdf6" stroke="#180917" stroke-width="10"/>
<path d="M170 540l-62 38 62 38zM830 540l62 38-62 38z" fill="#0070ff" stroke="#180917" stroke-width="8" stroke-linejoin="round"/>
<text x="500" y="590" text-anchor="middle" font-family="${DISPLAY}" font-size="34" letter-spacing="5" fill="#ff007f">ESTUDIANTE DE</text>
<text x="500" y="672" text-anchor="middle" font-family="${DISPLAY}" font-size="88" fill="#180917">KINDER</text>
</g>
<!-- score tag -->
<g transform="translate(500 790) rotate(3)">
<rect x="-86" y="-34" width="172" height="68" fill="#180917" transform="translate(5 6)"/>
<rect x="-86" y="-34" width="172" height="68" fill="#fff" stroke="#180917" stroke-width="7"/>
<text y="18" text-anchor="middle" font-family="${DISPLAY}" font-size="46" fill="#0070ff">${correct}/${total}</text>
</g>

<!-- stickers -->
${star(150, 190, 1.5, -14, '#ffee00')}
${star(860, 820, 1.1, 18, '#00e5ff')}
${star(880, 160, 0.8, 10, '#ff007f')}
<!-- smiley -->
<g transform="translate(850 330) rotate(12)">
<circle cx="5" cy="6" r="62" fill="#180917"/>
<circle r="62" fill="#ffee00" stroke="#180917" stroke-width="8"/>
<circle cx="-20" cy="-12" r="8" fill="#180917"/><circle cx="20" cy="-12" r="8" fill="#180917"/>
<path d="M-28 12q28 34 56 0" fill="none" stroke="#180917" stroke-width="8" stroke-linecap="round"/>
<circle cx="-38" cy="10" r="8" fill="#ff007f" opacity=".7"/><circle cx="38" cy="10" r="8" fill="#ff007f" opacity=".7"/>
</g>
<!-- crayon -->
<g transform="translate(130 640) rotate(-28)" stroke="#180917" stroke-width="7" stroke-linejoin="round">
<rect x="-26" y="-104" width="52" height="170" fill="#180917" stroke="none" transform="translate(6 6)"/>
<rect x="-26" y="-104" width="52" height="170" fill="#00e5ff"/>
<path d="M-26-70h52M-26 20h52" fill="none" stroke-width="5"/>
<path d="M-26-104h52l-26-44z" fill="#00e5ff"/>
<path d="M-26 66h52l-26 54z" fill="#ffd7a8"/>
</g>
<!-- apple -->
<g transform="translate(160 880) rotate(-10)">
<ellipse cx="6" cy="8" rx="56" ry="50" fill="#180917"/>
<path d="M0-30c-18-22-62-14-60 26 2 36 30 56 60 44 30 12 58-8 60-44 2-40-42-48-60-26z" fill="#ff3b3b" stroke="#180917" stroke-width="7" stroke-linejoin="round" transform="translate(0 6) scale(.92)"/>
<path d="M0-24q0-26 14-38" fill="none" stroke="#180917" stroke-width="7" stroke-linecap="round"/>
<path d="M8-48q28-26 42-2-18 16-42 2z" fill="#00c46a" stroke="#180917" stroke-width="6" stroke-linejoin="round"/>
</g>
<!-- heart -->
<g transform="translate(850 600) rotate(-14) scale(1.1)">
<path d="M0 44C-60 4-54-40-24-40c14 0 24 8 24 20 0-12 10-20 24-20 30 0 36 44-24 84z" fill="#180917" transform="translate(5 6)"/>
<path d="M0 44C-60 4-54-40-24-40c14 0 24 8 24 20 0-12 10-20 24-20 30 0 36 44-24 84z" fill="#ff007f" stroke="#180917" stroke-width="7" stroke-linejoin="round"/>
</g>
<!-- cloud -->
<g transform="translate(300 90)">
<path d="M-80 40a38 38 0 0 1 8-74 52 52 0 0 1 98-6 40 40 0 0 1 30 80z" fill="#180917" transform="translate(6 7)"/>
<path d="M-80 40a38 38 0 0 1 8-74 52 52 0 0 1 98-6 40 40 0 0 1 30 80z" fill="#fff" stroke="#180917" stroke-width="7" stroke-linejoin="round"/>
</g>
</svg>`;
}
