'use client';
import { Spinner } from '@/components/design/primitives';

import { useEffect, useState } from 'react';
import { ref, onValue, update } from 'firebase/database';
import { db } from '@/lib/firebase';
import { AdminLayout } from '@/components/admin/admin-layout';
import { Save, Loader2 } from 'lucide-react';
import { LegalRichText } from '@/components/site/legal-rich-text';
import { LEGAL_SERVICE_UPDATES, LEGAL_SERVICE_UPDATE_DATE, type LegalSlug } from '@/lib/legal-service-updates';
import { API_PRIVACY_SUMMARY, API_INTEGRATIONS_PRIVACY } from '@/lib/developers/terms';

const LEGAL_KEYS: {key:LegalSlug;label:string}[] = [
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'terms', label: 'Terms of Service' },
  { key: 'disclaimer', label: 'Disclaimer' },
  { key: 'cookie-policy', label: 'Cookie Policy' },
];

function parseSections(body: string) {
  return body
    .split(/\n(?=## )/g)
    .map((section) => section.trim())
    .filter(Boolean)
    .map((section) => {
      const lines = section.split('\n');
      return {
        heading: lines[0].replace(/^##\s*/, '').trim() || 'Section',
        body: lines.slice(1).join('\n').trim(),
      };
    });
}

export default function LegalAdminPage() {
  const [selected, setSelected] = useState<LegalSlug>('privacy');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!db) return;

    setLoading(true);

    return onValue(ref(db, `legal/${selected}`), (snapshot) => {
      const value = snapshot.val() || {};

      setTitle(value.title || '');
      setBody(
        Array.isArray(value.sections)
          ? value.sections
              .map((section: any) => `## ${section.heading}\n${section.body}`)
              .join('\n\n')
          : value.body || ''
      );

      setLoading(false);
    });
  }, [selected]);

  const save = async () => {
    if (!db) return;

    setSaving(true);

    const sections = parseSections(body);

    try {
      await update(ref(db, `legal/${selected}`), {
        title,
        lastUpdated: Date.now(),
        updatedAt: Date.now(),
        createdAt: Date.now(),
        sections,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent mb-3">
            AURONIX ADMIN
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Legal</h1>
          <p className="mt-2 text-sm text-foreground-muted">
            Edit the original legal content. Published service clarifications are appended automatically and remain separate from this editor.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          {LEGAL_KEYS.map((item) => (
            <button
              key={item.key}
              onClick={() => setSelected(item.key)}
              className={`rounded-xl px-4 py-2 text-sm font-medium border transition-colors ${
                selected === item.key
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border bg-card hover:bg-secondary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="ac-content-panel p-6 space-y-5">
          {loading ? (
            <Spinner className="w-6 h-6" />
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Page Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 rounded-xl border border-border bg-background px-4 text-sm"
                  placeholder={LEGAL_KEYS.find((x) => x.key === selected)?.label}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Content
                </label>
                <p className="text-xs text-foreground-muted mb-2">
                  Use <code>## Heading</code>, <code>**bold**</code>, <code>*italic*</code>, <code>[link text](https://...)</code>, and lines beginning with <code>-</code> for lists. Raw HTML is not accepted.
                </p>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={22}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm font-mono"
                />
              </div>

              <button
                onClick={save}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 text-sm font-medium disabled:opacity-50"
              >
                {saving ? (
                  <Spinner className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saving ? 'Saving…' : 'Save Legal Content'}
              </button>
            </>
          )}
        </div>

        {!loading && body.trim() && (
          <div className="ac-content-panel p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold">Live public preview</h2>
                <p className="mt-1 text-xs text-foreground-muted">Bold, italic, links, and lists render exactly as they will on the public legal page.</p>
              </div>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">{parseSections(body).length + LEGAL_SERVICE_UPDATES[selected].length} sections + service-specific notices</span>
            </div>
            <div className="space-y-8 rounded-xl border border-border bg-background p-5">
              {[...parseSections(body), ...LEGAL_SERVICE_UPDATES[selected]].map((section, index) => (
                <section key={`${section.heading}-${index}`}>
                  <h3 className="mb-3 text-lg font-semibold tracking-tight">{section.heading}</h3>
                  <LegalRichText value={section.body} />
                </section>
              ))}
              <p className="text-xs text-foreground-muted">Service clarifications added {LEGAL_SERVICE_UPDATE_DATE}; editable original text remains unchanged.</p>
              {selected==='privacy'&&<section><h3 className="mb-3 text-lg font-semibold">AIO developer accounts, API and payment records</h3><LegalRichText value={API_PRIVACY_SUMMARY+'\n\n'+API_INTEGRATIONS_PRIVACY}/></section>}
              {selected==='terms'&&<section><h3 className="mb-3 text-lg font-semibold">AIO API, prepaid credits and manual payment approval</h3><LegalRichText value="See the separate [API Terms](/aio/developers/terms) for developer access, prices, billing, refunds and privacy."/></section>}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
