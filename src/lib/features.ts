/**
 * Switches for parts of the site that are turned off, not deleted.
 * Set one to `true` (and redeploy) to bring it back.
 */
export const FEATURES = {
    /** Nickname prompt in the games menu. Nothing is saved on a server. */
    playerName: false as boolean,
};

/** Name the older games use while the nickname prompt is off. Nothing is saved with it. */
export const GUEST_NAME = 'Pantcake';
