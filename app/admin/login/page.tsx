'use client';
import { SnuzeiiiiSignIn } from '@/components/site/snuzeiiii-sign-in';
import {RouteArtwork} from '@/components/site/route-artwork';
import { VerificationCode } from '@/components/ui/verification-code';
import { userFacingError } from '@/lib/user-facing-error';
import { Spinner } from '@/components/design/primitives';

import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth';
import { getData } from '@/lib/firebase-db';
import { useRouter } from 'next/navigation';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { UserProfile } from '@/lib/types';
import { AuronixMark } from '@/components/site/auronix-mark';

export default function AdminLoginPage() {
  const [identityReady,setIdentityReady]=useState(false);
  useEffect(()=>onAuthStateChanged(auth,user=>setIdentityReady(!!user)),[]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');

  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>, useIdentity=false) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      if (mfaRequired) {
        const token = await auth.currentUser?.getIdToken();
        const response = await fetch('/api/admin/mfa/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` }, body: JSON.stringify({ code: mfaCode, device: `${navigator.platform || 'Browser'} · ${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'}` }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to verify security code.');
        toast({ title: 'Security verified', description: 'Your protected admin session is ready.' });
        router.push('/admin');
        return;
      }

      const result = useIdentity && auth.currentUser ? {user:auth.currentUser} : await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const profile = await getData<UserProfile>(
        `users/${result.user.uid}`
      );

      if (!profile) {
        await auth.signOut();

        toast({
          title: 'Admin profile not found',
          description:
            'Your Auronix administrator profile is unavailable. Contact an account owner for access.',
          variant: 'destructive',
        });

        setLoading(false);
        return;
      }

      if (profile.role !== 'admin') {
        await auth.signOut();

        toast({
          title: 'Access denied',
          description: 'This account does not have administrator access.',
          variant: 'destructive',
        });

        setLoading(false);
        return;
      }

      const token = await result.user.getIdToken();
      const mfaResponse = await fetch('/api/admin/mfa/request', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ device: `${navigator.platform || 'Browser'} · ${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'}` }) });
      const mfaData = await mfaResponse.json();
      if (!mfaResponse.ok) throw new Error(mfaData.error || 'Unable to start admin security verification.');
      if (mfaData.required) {
        setMfaRequired(true);
        setMaskedEmail(mfaData.emailMasked || result.user.email || 'your admin email');
        toast({ title: 'Security code sent', description: 'Enter the code to continue.' });
        setLoading(false);
        return;
      }

      toast({
        title: 'Welcome back',
        description: 'Redirecting to dashboard…',
      });

      router.push('/admin');
    } catch (err: unknown) {
      console.error('Admin login error:', err);

      let message = 'Unable to sign in.';

      if (err && typeof err === 'object' && 'code' in err) {
        const code = String(
          (err as { code?: unknown }).code || ''
        );

        switch (code) {
          case 'auth/invalid-credential':
          case 'auth/invalid-login-credentials':
            message = 'The email or password is incorrect.';
            break;

          case 'auth/user-not-found':
            message = 'The email or password is incorrect.';
            break;

          case 'auth/wrong-password':
            message = 'The password is incorrect.';
            break;

          case 'auth/invalid-email':
            message = 'The email address is invalid.';
            break;

          case 'auth/user-disabled':
            message = 'This Auronix account is disabled. Contact support.';
            break;

          case 'PERMISSION_DENIED':
          case 'database/permission-denied':
            message = 'Your account profile is unavailable. Contact support.';
            break;

          default:
            message = userFacingError(err, 'Auronix Auth is temporarily unavailable. Please try again.');
        }
      }

      toast({
        title: 'Auronix Auth',
        description: message,
        variant: 'destructive',
      });

      setLoading(false);
    }
  };

  return (
    <div className="ax-auth-screen"><aside className="ax-auth-story"><Link href="/" className="ax-brand"><AuronixMark/><span>Auronix<small>COMMERCE LLC</small></span></Link><div><span className="ax-kicker">AURONIX COMMERCE OS</span><h2>Every connection.<br/>Every operation.<br/>One clear view.</h2><p>Your workspace for the relationships, products, and conversations that move commerce forward.</p></div><footer>Auronix Commerce LLC · Private administration</footer></aside><div className="ax-auth-form">
      <div>
        <div className="ax-auth-intro">
          <Link
            href="/"
            className="inline-flex items-center gap-2 mb-6"
          >
            <AuronixMark />

            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight">
                AURONIX
              </span>

              <span className="text-[10px] font-medium tracking-[0.15em] text-foreground-muted uppercase">
                Admin
              </span>
            </div>
          </Link>

          <h1 className="text-2xl font-semibold tracking-tight mb-2">
            Admin Login
          </h1><RouteArtwork/>

          <p className="text-sm text-foreground-muted">
            {mfaRequired ? `Enter the security code sent to ${maskedEmail}.` : 'Sign in to the admin dashboard.'}
          </p>
        </div>

        <SnuzeiiiiSignIn next="/admin/login"/>{identityReady && !mfaRequired && <button type="button" className="sn-identity-button" disabled={loading} onClick={()=>void handleSubmit({preventDefault(){}} as any,true)}>Continue with signed-in account</button>}<form
          onSubmit={handleSubmit}
          className="space-y-5 ac-content-panel p-8"
        >
          {!mfaRequired && <div>
            <Label
              htmlFor="email"
              className="mb-2 block"
            >
              Email
            </Label>

            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="admin@example.com"
            />
          </div>}

          {!mfaRequired && <div>
            <Label
              htmlFor="password"
              className="mb-2 block"
            >
              Password
            </Label>

            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </div>}

          {mfaRequired && <VerificationCode id="mfaCode" value={mfaCode} onChange={setMfaCode} autoFocus label="Six-digit security code" hint="Enter the code from your admin sign-in email." />}

          <Button
            type="submit"
            disabled={loading || (mfaRequired && mfaCode.length !== 6)}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Spinner className="w-4 h-4 mr-2" />
                {mfaRequired ? 'Verifying…' : 'Signing in…'}
              </>
            ) : (
              <>
                {mfaRequired ? 'Verify and continue' : 'Sign In'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </form>

        <div className="ac-login-links text-center mt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to website
          </Link>
        </div>
      </div>
    </div></div>
  );
}
