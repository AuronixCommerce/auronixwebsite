import { buildNoIndexSeo } from '@/lib/seo';
import { AccountVerification } from '@/components/site/account-verification';
import '../account.css';
export const metadata=buildNoIndexSeo('Verify your Auronix account','Confirm your email address for your Auronix account.','/account/verify');
export default function VerifyPage(){return <AccountVerification/>;}
