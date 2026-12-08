import { TEAM_KEYWORDS, TEAMS, type Team } from "@beyblade/shared";

/** Türkçe büyük/küçük harf farkını ve ı/i farkını yok sayar: "KIRMIZI", "Kırmızı", "MAVI" eşleşir. */
const normalize = (text: string): string => text.toLocaleLowerCase("tr-TR").replace(/ı/g, "i");

const KEYWORDS: Record<Team, Set<string>> = {
  red: new Set(TEAM_KEYWORDS.red.map(normalize)),
  blue: new Set(TEAM_KEYWORDS.blue.map(normalize)),
};

/**
 * G3: mesajda tek bir takımın anahtar kelimesi geçiyorsa o takımı döndürür.
 * İki takım birden geçiyorsa ya da hiçbiri yoksa null.
 */
export function detectTeam(text: string): Team | null {
  const tokens = normalize(text).split(/[^\p{L}]+/u).filter(Boolean);
  const found = TEAMS.filter((team) => tokens.some((t) => KEYWORDS[team].has(t)));
  return found.length === 1 ? found[0]! : null;
}
