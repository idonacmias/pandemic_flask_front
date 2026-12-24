// Pages that need a player send visitors to the login page with ?next=<where
// they were>, and the login page sends them back there (an invite link
// opened while logged out still leads to its room).

export const loginPath = (pathname) => `/?next=${encodeURIComponent(pathname)}`;

// Only paths of this site (not "//other.site" or "https://..."), as the browser
// reads them: "/\other.site" is another site too.
export function safeNext(next) {
  try {
    const here = window.location.origin;
    return next.startsWith("/") && new URL(next, here).origin === here ? next : "/lobbies";
  } catch {                      // (nothing, or not an address at all)
    return "/lobbies";
  }
}
