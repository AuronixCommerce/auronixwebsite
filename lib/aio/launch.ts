// Shared public-chat transition deadline. Never calculate it from page-load time.
export const AIO_LAUNCH_AT = Date.parse('2026-12-20T12:10:00Z');
export const AIO_LAUNCH_START = AIO_LAUNCH_AT - 7 * 86400000;
export const AIO_LAUNCH_ISO = '2026-12-20T12:10:00Z';
export const AIO_LAUNCH_LABEL = 'December 20, 2026 · 5:10 PM PKT / 12:10 PM UTC';
export function aioThreeLaunched(now=Date.now()){return now>=AIO_LAUNCH_AT;}
export function aioLaunchCountdown(now:number){
 const total=Math.max(0,Math.ceil((AIO_LAUNCH_AT-now)/1000));
 return {total,days:Math.floor(total/86400),hours:Math.floor(total/3600)%24,minutes:Math.floor(total/60)%60,seconds:total%60,progress:Math.min(1,Math.max(0,(now-AIO_LAUNCH_START)/(AIO_LAUNCH_AT-AIO_LAUNCH_START)))};
}
