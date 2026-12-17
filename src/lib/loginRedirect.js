// Pages that need a player send visitors to the login page with ?next=<where
// they were>, and the login page sends them back there (an invite link
// opened while logged out still leads to its room).

export const loginPath = (pathname) => `/?next=${encodeURIComponent(pathname)}`;

// Only paths of this site (not "//other.site" or "https://...").
export function safeNext(next) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/lobbies";
}
