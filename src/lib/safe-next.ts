/** Only same-site absolute paths. Rejects "//host", backslash tricks, schemes and control characters (open-redirect guard). */
export const safeNext = (n: string) => (/^\/(?![/\\])[A-Za-z0-9\-._~/?=&%#]*$/.test(n) && n.length <= 300 ? n : "/");
