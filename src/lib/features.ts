/**
 * Switches for parts of the site that are turned off, not deleted.
 * Set one to `true` (and redeploy) to bring it back. Each says what it needs.
 */
export const FEATURES: Record<'admin' | 'supabase' | 'playerName' | 'messages', boolean> = {
    /** /admin and /api/admin. Needs ADMIN_PASSWORD and ADMIN_JWT_SECRET (32+ characters). */
    admin: false,
    /** Scores, leaderboards and social metrics history. Needs the NEXT_PUBLIC_SUPABASE_* variables. */
    supabase: false,
    /** Nickname prompt in the games menu. Only useful together with `supabase`. */
    playerName: false,
    /** The message wall (/mensajes) and its moderation endpoint. */
    messages: false,
};

/** Name the older games use while the nickname prompt is off. Nothing is saved with it. */
export const GUEST_NAME = 'Pantcake';

const OFF_PATHS: { enabled: () => boolean; paths: string[] }[] = [
    { enabled: () => FEATURES.admin, paths: ['/admin', '/api/admin'] },
    { enabled: () => FEATURES.messages, paths: ['/mensajes', '/api/moderate-message'] },
];

export const isDisabledPath = (path: string) =>
    OFF_PATHS.some((f) => !f.enabled() && f.paths.some((p) => path === p || path.startsWith(`${p}/`)));
