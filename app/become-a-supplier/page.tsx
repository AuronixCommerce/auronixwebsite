'use client';
import { SupplierDraftTools } from '@/components/partner/draft-tools';
import { PartnerPortalPreview } from '@/components/site/partner-portal-preview';
import { CatalogPreview } from '@/components/partner/catalog-preview';
import { trackInsight } from '@/components/partner/site-tools';
import { SupplierVideoGuide } from '@/components/site/supplier-video-guide';
import { userFacingError } from '@/lib/user-facing-error';
import { Spinner } from '@/components/design/primitives';

import { FormField } from '@/components/design/primitives';
import { SupplierJourney } from '@/components/design/journey';
import { ProgressIndicator } from '@/components/design/primitives';
import { useEffect, useState } from 'react';
import { SiteLayout } from '@/components/site/site-layout';
import { PageHeader } from '@/components/site/page-header';
import { Section } from '@/components/site/section';
import { Reveal } from '@/components/site/reveal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { DISTRIBUTION_MODELS } from '@/lib/constants';
import { CheckCircle2, ArrowRight, FileArchive, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function BecomeSupplierPage() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submissionId, setSubmissionId] = useState('');
  const [catalogFile, setCatalogFile] = useState<File | null>(null);
  const [authorizationFile, setAuthorizationFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    website: '',
    country: '',
    categories: '',
    yearsInBusiness: '',
    distributionModel: '',
    catalogUrl: '',
    brands: '',
    minimumOrderQuantity: '',
    pricingModel: '',
    currency: 'USD',
    leadTimeDays: '',
    incoterms: '',
    commercialNotes: '',
    message: '',
    consent: false,
  });

  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  useEffect(() => { try { const raw = sessionStorage.getItem('auronix-supplier-preferences'); if (raw) { const saved = JSON.parse(raw); setForm(previous => ({...previous, country: typeof saved.country === 'string' ? saved.country : '', distributionModel: typeof saved.distributionModel === 'string' ? saved.distributionModel : ''})); } } catch {} setPreferencesLoaded(true); }, []);
  useEffect(() => { if(!preferencesLoaded) return; try { if(success) sessionStorage.removeItem('auronix-supplier-preferences'); else sessionStorage.setItem('auronix-supplier-preferences', JSON.stringify({country: form.country, distributionModel: form.distributionModel})); } catch {} }, [form.country, form.distributionModel, preferencesLoaded, success]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.companyName.trim()) e.companyName = 'Company name is required.';
    if (!form.contactName.trim()) e.contactName = 'Contact name is required.';
    if (!form.email.trim()) e.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Please enter a valid email.';
    if (!form.phone.trim()) e.phone = 'Phone is required.';
    if (!form.categories.trim()) e.categories = 'Product categories are required.';
    if (!form.consent) e.consent = 'You must agree to be contacted.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;

    if ((catalogFile?.size || 0) + (authorizationFile?.size || 0) > 4 * 1024 * 1024) {
      toast({ title: 'Files too large', description: 'Keep the catalog and LOA under 4 MB combined.', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const submission = {
        companyName: form.companyName.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        website: form.website.trim() || undefined,
        country: form.country.trim() || undefined,
        categories: form.categories.trim(),
        yearsInBusiness: form.yearsInBusiness || undefined,
        distributionModel: form.distributionModel || undefined,
        catalogUrl: form.catalogUrl.trim() || undefined,
        message: form.message.trim() || undefined,
        consent: form.consent,
      };
      const payload = new FormData();
      Object.entries({ ...submission, brands: form.brands.trim(), minimumOrderQuantity: form.minimumOrderQuantity.trim(), pricingModel: form.pricingModel.trim(), currency: form.currency.trim(), leadTimeDays: form.leadTimeDays.trim(), incoterms: form.incoterms.trim(), commercialNotes: form.commercialNotes.trim() }).forEach(([key, value]) => {
        if (value !== undefined) payload.append(key, String(value));
      });
      if (catalogFile) payload.append('catalogFile', catalogFile);
      if (authorizationFile) payload.append('authorizationFile', authorizationFile);
      const response = await fetch('/api/supplier/apply', { method: 'POST', body: payload });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to submit supplier information.');
      setSubmissionId(result.submissionId || '');
      setSuccess(true);
      trackInsight('supplier_submit');
      toast({ title: 'Submission received', description: 'We will be in touch soon.' });
    } catch (err) {
      toast({
        title: 'Submission failed',
        description: err instanceof Error ? userFacingError(err) : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  if (success) {
    return (
      <SiteLayout>
        <Section className="min-h-[60vh] flex items-center">
          <Reveal className="ac-success max-w-lg mx-auto text-center">
            <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight mb-4">Submission received.</h1>
            <p className="text-lg text-foreground-muted leading-relaxed mb-8">
              Thank you for your interest in partnering with Auronix. We have received your
              information and will review it carefully. If there is a fit, we will be in touch soon.
            </p>
            <Link className="op-primary mb-5" href="/supplier/track">Track this submission</Link>
            {submissionId && <div className="ac-content-panel mb-7 px-5 py-4 text-left"><span className="block text-xs font-semibold uppercase tracking-[0.14em] text-foreground-muted">Private reference</span><strong className="mt-1 block font-mono text-sm">{submissionId}</strong></div>}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/">
                <Button variant="outline">Return Home</Button>
              </Link>
              <Link href="/contact">
                <Button>
                  Contact Us
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </Reveal>
        </Section>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Become a Supplier"
        title={<>Put your products in motion.</>}
        description="We are interested in connecting with legitimate suppliers, distributors, manufacturers, wholesalers, and quality brands. Tell us about your business."
      />

      <Section className="border-t border-border">
        <PartnerPortalPreview mode="supplier" />
        <SupplierVideoGuide />
        <SupplierDraftTools form={form} onRestore={value=>setForm(previous=>({...previous,...value}))} catalog={!!catalogFile} authorization={!!authorizationFile}/>
        <div className="ac-form-layout ac-supplier-form-layout"><aside className="ac-supplier-guide"><span className="ac-eyebrow">Supplier partnership</span><SupplierJourney current={1}/></aside>
          <Reveal>
            <form onSubmit={handleSubmit} className="ac-form-panel space-y-6"><ProgressIndicator value={[form.companyName,form.contactName,form.email,form.phone,form.categories,form.consent].filter(Boolean).length/6*100} label="Required information"/>
              {/* Company info */}
              <div className="grid sm:grid-cols-2 gap-5">
                <FormField label="Company Name" required error={errors.companyName}>
                  <Input
                    value={form.companyName}
                    onChange={(e) => update('companyName', e.target.value)}
                    placeholder="Acme Manufacturing"
                    aria-invalid={!!errors.companyName}
                  />
                </FormField>
                <FormField label="Contact Name" required error={errors.contactName}>
                  <Input
                    value={form.contactName}
                    onChange={(e) => update('contactName', e.target.value)}
                    placeholder="Jane Doe"
                    aria-invalid={!!errors.contactName}
                  />
                </FormField>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <FormField label="Business Email" required error={errors.email}>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                    placeholder="jane@acme.com"
                    aria-invalid={!!errors.email}
                  />
                </FormField>
                <FormField label="Phone" required error={errors.phone}>
                  <Input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => update('phone', e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    aria-invalid={!!errors.phone}
                  />
                </FormField>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <FormField label="Website">
                  <Input
                    value={form.website}
                    onChange={(e) => update('website', e.target.value)}
                    placeholder="https://acme.com"
                  />
                </FormField>
                <FormField label="Country">
                  <Input
                    value={form.country}
                    onChange={(e) => update('country', e.target.value)}
                    placeholder="United States"
                  />
                </FormField>
              </div>

              <FormField label="Product Categories" required error={errors.categories}>
                <Input
                  value={form.categories}
                  onChange={(e) => update('categories', e.target.value)}
                  placeholder="Home goods, electronics, apparel…"
                  aria-invalid={!!errors.categories}
                />
              </FormField>

              <div className="grid sm:grid-cols-2 gap-5">
                <FormField label="Years in Business">
                  <Input
                    value={form.yearsInBusiness}
                    onChange={(e) => update('yearsInBusiness', e.target.value)}
                    placeholder="5"
                  />
                </FormField>
                <FormField label="Distribution Model">
                  <Select
                    value={form.distributionModel}
                    onValueChange={(v) => update('distributionModel', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select model" />
                    </SelectTrigger>
                    <SelectContent>
                      {DISTRIBUTION_MODELS.map((model) => (
                        <SelectItem key={model} value={model}>
                          {model}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              <FormField label="Catalog URL">
                <Input
                  value={form.catalogUrl}
                  onChange={(e) => update('catalogUrl', e.target.value)}
                  placeholder="https://acme.com/catalog"
                />
              </FormField>

              <div className="ac-content-panel p-5 space-y-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 text-accent" />
                  <div><h2 className="font-semibold">Secure supplier documents</h2><p className="mt-1 text-sm text-foreground-muted">Upload a private catalog and brand-authorization document. Files are available only to your review team.</p></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <FileField label="Product catalog" file={catalogFile} onChange={setCatalogFile} />
                  <FileField label="Letter of authorization (LOA)" file={authorizationFile} onChange={setAuthorizationFile} />
                </div>
                <p className="text-xs text-foreground-muted">PDF, JPG, PNG, WebP, CSV, XLS, or XLSX · 4 MB combined maximum</p>
              </div>

              <CatalogPreview file={catalogFile} onUseFile={setCatalogFile}/>
              <div className="space-y-5">
                <div><span className="ac-eyebrow">Commercial profile</span><h2 className="mt-2 text-xl font-semibold">Supply terms</h2></div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <FormField label="Brands represented"><Input value={form.brands} onChange={(e) => update('brands', e.target.value)} placeholder="Brand names or private label" /></FormField>
                  <FormField label="Minimum order quantity"><Input value={form.minimumOrderQuantity} onChange={(e) => update('minimumOrderQuantity', e.target.value)} placeholder="e.g. 500 units" /></FormField>
                  <FormField label="Pricing model"><Input value={form.pricingModel} onChange={(e) => update('pricingModel', e.target.value)} placeholder="Wholesale, tiers, MAP…" /></FormField>
                  <FormField label="Currency"><Input value={form.currency} onChange={(e) => update('currency', e.target.value)} placeholder="USD" maxLength={12} /></FormField>
                  <FormField label="Lead time (days)"><Input type="number" min="0" max="1000" value={form.leadTimeDays} onChange={(e) => update('leadTimeDays', e.target.value)} placeholder="30" /></FormField>
                  <FormField label="Incoterms"><Input value={form.incoterms} onChange={(e) => update('incoterms', e.target.value)} placeholder="EXW, FOB, DDP…" /></FormField>
                </div>
                <FormField label="Commercial notes"><Textarea value={form.commercialNotes} onChange={(e) => update('commercialNotes', e.target.value)} placeholder="Volume tiers, samples, production capacity, or fulfillment details." rows={4} /></FormField>
              </div>

              <FormField label="Message">
                <Textarea
                  value={form.message}
                  onChange={(e) => update('message', e.target.value)}
                  placeholder="Tell us about your products, capabilities, and what you are looking for in a partnership."
                  rows={5}
                />
              </FormField>

              {/* Consent */}
              <div className="flex items-start gap-3">
                <Checkbox
                  id="consent"
                  checked={form.consent}
                  onCheckedChange={(v) => update('consent', v === true)}
                  className="mt-1"
                />
                <div>
                  <Label htmlFor="consent" className="text-sm cursor-pointer">
                    I agree to be contacted by Auronix Commerce LLC regarding this submission.
                  </Label>
                  {errors.consent && (
                    <p className="text-sm text-destructive mt-1">{errors.consent}</p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto"
                size="lg"
              >
                {submitting ? (
                  <>
                    <Spinner className="w-4 h-4 mr-2" />
                    Submitting…
                  </>
                ) : (
                  <>
                    Submit Application
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </form>
          </Reveal>
        </div>
      </Section>
    </SiteLayout>
  );
}

function FileField({ label, file, onChange }: { label: string; file: File | null; onChange: (file: File | null) => void }) {
  return <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-background/30 p-4 transition hover:border-accent/50">
    <span className="flex items-center gap-2 text-sm font-medium"><FileArchive className="h-4 w-4" />{label}</span>
    <span className="mt-2 block truncate text-xs text-foreground-muted">{file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : 'Choose a private file'}</span>
    <input className="sr-only" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.csv,.xls,.xlsx" onChange={(event) => onChange(event.target.files?.[0] || null)} />
  </label>;
}
