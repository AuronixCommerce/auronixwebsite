import { snuzeiiiiSignInURL } from '@/lib/auronix-account-policy';
export function SnuzeiiiiSignIn({next='/aio/chat'}:{next?:string}){
 return <a className="sn-identity-button" href={snuzeiiiiSignInURL(next)}><img src="/snuzeiiii/mark.svg" width="25" height="25" alt=""/>Sign in with Snuzeiiii</a>;
}
