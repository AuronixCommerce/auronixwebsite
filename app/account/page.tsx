import { buildNoIndexSeo } from '@/lib/seo';
import { AuronixAccount } from '@/components/site/auronix-account';
import './account.css';
export const metadata=buildNoIndexSeo('Your Auronix Account','Sign in or create your Auronix account with email and password, or continue with Snuzeiiii.','/account');
export default function AccountPage(){return <AuronixAccount/>;}
