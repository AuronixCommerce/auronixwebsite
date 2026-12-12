export const ACCOUNT_COOKIE = '__Secure-auronix_account';
export const ACCOUNT_SESSION_SECONDS = 5 * 24 * 60 * 60;
export function accountReturnPath(raw: unknown) {
  if (typeof raw !== 'string' || raw.length > 2048) return '/account';
  try {const url = new URL(raw, 'https://auronixcommerce.com');
    if (url.username || url.password || url.protocol !== 'https:') return '/account';
    if (!['auronixcommerce.com','snuzeiiii.auronixcommerce.com'].includes(url.hostname) || url.port) return '/account';
    if (url.hostname === 'auronixcommerce.com') return url.pathname + url.search + url.hash;
    return url.href;
  } catch {return '/account';}
}
export function accountStatusBlocked(profile: any, disabled = false) {
  return disabled || ['disabled','suspended'].includes(profile?.status) || (profile?.banned === true && (!profile.bannedUntil || Number(profile.bannedUntil) > Date.now()));
}
export function recentAccountAuthentication(authTime: unknown, now = Date.now()) {
  return typeof authTime === 'number' && authTime * 1000 <= now + 30000 && now - authTime * 1000 < 5 * 60 * 1000;
}

// Only the first-party identity app may establish the shared identity session.
export function trustedAccountOrigin(request: Request) {
 const origin=request.headers.get('origin');
 return origin===new URL(request.url).origin || origin==='https://snuzeiiii.auronixcommerce.com';
}
export function accountApplicationPath(raw: unknown) {
 const safe=accountReturnPath(raw);
 return safe.startsWith('/')&&!safe.startsWith('//')&&!safe.startsWith('/account')?safe:'/aio/chat';
}
export function snuzeiiiiSignInURL(next='/aio/chat') {
 const callback=new URL('https://auronixcommerce.com/account/callback');
 callback.searchParams.set('next',accountApplicationPath(next));
 const url=new URL('https://snuzeiiii.auronixcommerce.com/account');
 url.searchParams.set('returnTo',callback.href);
 return url.href;
}
