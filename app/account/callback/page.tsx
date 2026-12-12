import { AuronixAccount } from '@/components/site/auronix-account';
import { buildNoIndexSeo } from '@/lib/seo';
import '../account.css';
export const metadata=buildNoIndexSeo('Continue with Snuzeiiii','Confirm your Snuzeiiii identity to sign in to Auronix.','/account/callback');
export default function Page(){return <AuronixAccount callback/>;}
