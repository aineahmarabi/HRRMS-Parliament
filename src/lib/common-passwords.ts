/** Words people (and attack dictionaries) reach for first. Compared after un-leeting and stripping digits and symbols. */
const BASES = new Set([
  "password", "passw", "pass", "welcome", "parliament", "parliamentary", "kenya", "nairobi", "admin", "administrator", "root", "qwerty", "qwertyuiop",
  "asdfgh", "asdfghjkl", "zxcvbn", "letmein", "changeme", "iloveyou", "monkey", "dragon", "football", "login", "master", "secret", "hrms", "hr",
  "intern", "trainee", "attachee", "internship", "test", "tester", "user", "guest", "default", "temp", "temporary", "abc", "abcd", "abcdef", "aaaa",
  "harambee", "uhuru", "karibu", "asante", "mombasa", "kisumu", "nakuru", "senate", "assembly", "hansard", "speaker", "clerk", "mheshimiwa",
]);
const LEET: Record<string, string> = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

export function isCommonPassword(pw: string): boolean {
  const lower = pw.toLowerCase();
  const unleeted = [...lower].map((c) => LEET[c] ?? c).join("");
  for (const candidate of [lower, unleeted]) {
    const letters = candidate.replace(/[^a-z]/g, "");
    if (BASES.has(letters)) return true;
    for (const b of BASES) if (b.length >= 5 && letters.startsWith(b) && letters.length - b.length <= 3) return true;
  }
  return /^(.)\1+$/.test(pw) || /^(0123456789|1234567890|abcdefghij)/i.test(pw);
}
