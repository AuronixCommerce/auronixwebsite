import { buildNoIndexSeo } from '@/lib/seo';
import { AuronixAccount } from '@/components/site/auronix-account';
import './account.css';
export const metadata=buildNoIndexSeo('Your Snuzeiiii Account','Sign in or create one account for Snuzeiiii and Auronix services.','/account');
export default function AccountPage(){return <AuronixAccount/>;}
