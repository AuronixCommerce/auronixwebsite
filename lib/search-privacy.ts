// Shared by the search UI and server so sensitive queries stay in local matching.
export function containsPrivateSearchData(query: string): boolean {
  return /\S+@\S+|\b(?:password|passcode|otp|api[_ -]?key|secret|token)\s*[:=]\s*\S+|\b\d{7,}\b|\b(?:gsk_|(?:sk|pk)[_-])[A-Za-z0-9_-]{12,}|\bBearer\s+\S+|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/i.test(query);
}
