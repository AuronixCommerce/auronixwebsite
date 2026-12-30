import { userFacingError } from '@/lib/user-facing-error';
import { NextResponse } from 'next/server';

import {
  adminDb,
} from '@/lib/firebase-admin';

import {
  requireAdmin,
} from '@/lib/server-auth';

import {
  sendNewsletterEmail,
} from '@/lib/server-newsletter';
import { writeAuditLog } from '@/lib/server-audit';
import { randomBytes } from 'crypto';

function clean(
  value: unknown,
  max = 20000
) {
  return typeof value === 'string'
    ? value.trim().slice(0, max)
    : '';
}

function isValidEmail(
  value: string
) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    value
  );
}

export async function POST(
  request: Request
) {
  try {
    const decoded = await requireAdmin(
      request
    );

    const body =
      await request.json();

    const subject =
      clean(
        body?.subject,
        200
      );

    const html =
      clean(
        body?.html,
        50000
      );

    const suppliedText =
      clean(
        body?.text,
        20000
      );

    if (!subject) {
      return NextResponse.json(
        {
          error:
            'Newsletter subject is required.',
        },
        {
          status: 400,
        }
      );
    }

    if (!html) {
      return NextResponse.json(
        {
          error:
            'Newsletter HTML is required.',
        },
        {
          status: 400,
        }
      );
    }

    if (!suppliedText) {
      return NextResponse.json(
        {
          error:
            'Newsletter plain-text content is required.',
        },
        {
          status: 400,
        }
      );
    }

    const subscribersSnapshot =
      await adminDb
        .ref(
          'newsletterSubscribers'
        )
        .get();

    const rawSubscribers =
      subscribersSnapshot.exists()
        ? subscribersSnapshot.val()
        : {};

    const subscribers =
      rawSubscribers &&
      typeof rawSubscribers ===
        'object'
        ? Object.values(
            rawSubscribers as Record<
              string,
              {
                  email?: unknown;
                  active?: unknown;
                  name?: unknown;
                  id?: unknown;
                  unsubscribeToken?: unknown;
              }
            >
          )
        : [];

    const activeSubscribers =
      subscribers.filter(
        (
          subscriber
        ) => {
          const email =
            clean(
              subscriber?.email,
              320
            );

          return (
            subscriber?.active ===
              true &&
            isValidEmail(
              email
            )
          );
        }
      );

    if (
      activeSubscribers.length ===
      0
    ) {
      return NextResponse.json(
        {
          error:
            'There are currently no active newsletter subscribers.',
        },
        {
          status: 400,
        }
      );
    }

    const campaignRef =
      adminDb
        .ref(
          'newsletterCampaigns'
        )
        .push();

    const campaignId =
      campaignRef.key ||
      `campaign-${Date.now()}`;

    const startedAt =
      Date.now();

    await campaignRef.set({
      id:
        campaignId,

      subject,

      type:
        'newsletter',

      status:
        'sending',

      createdAt:
        startedAt,

      startedAt,

      totalRecipients:
        activeSubscribers.length,

      sent:
        0,

      failed:
        0,
    });

    let sent = 0;
    let failed = 0;

    const failures: Array<{
      email: string;
      error: string;
    }> = [];

    /*
     * Send individually so one invalid subscriber
     * cannot stop the entire campaign.
     */
    for (
      const subscriber of activeSubscribers
    ) {
      const email =
        clean(
          subscriber?.email,
          320
        );

      const name =
        clean(
          subscriber?.name,
          200
        );

      try {
        const unsubscribeToken = clean(subscriber?.unsubscribeToken, 200) || randomBytes(32).toString('hex');
        if (!subscriber?.unsubscribeToken && subscriber?.id) await adminDb.ref(`newsletterSubscribers/${clean(subscriber.id, 200)}`).update({ unsubscribeToken, updatedAt: Date.now() });
        const delivery = await sendNewsletterEmail({ email, name, unsubscribeToken }, subject, html, suppliedText);

        sent +=
          1;

        await campaignRef.child('deliveries').push().set({ subscriberId: clean(subscriber?.id, 200), email, status: 'sent', providerMessageId: clean((delivery as any)?.messageId, 500), sentAt: Date.now(), updatedAt: Date.now() });
      } catch (
        error
      ) {
        failed +=
          1;

        failures.push({
          email,

          error:
            error instanceof Error
              ? userFacingError(error)
              : 'Unknown email error.',
        });

        await campaignRef.child('deliveries').push().set({ subscriberId: clean(subscriber?.id, 200), email, status: 'failed', error: error instanceof Error ? userFacingError(error).slice(0, 500) : 'Unknown email error.', failedAt: Date.now(), updatedAt: Date.now() });
      }

      await campaignRef.update({
        sent,
        failed,
      });
    }

    const completedAt =
      Date.now();

    const status =
      sent > 0 && failed === 0
        ? 'completed'
        : sent > 0
          ? 'completed-with-errors'
          : 'failed';

    await campaignRef.update({
      status,

      completedAt,

      sent,

      failed,

      totalRecipients:
        activeSubscribers.length,

      failures:
        failures.length > 0
          ? failures
          : null,
    });

    await writeAuditLog({ actorUid: decoded.uid, actorEmail: decoded.email || '', action: 'NEWSLETTER_CAMPAIGN_SENT', targetType: 'newsletterCampaign', targetId: campaignId, summary: `Newsletter sent to ${sent} subscriber(s); ${failed} failed.`, metadata: { subject, sent, failed }, request });

    return NextResponse.json({
      success:
        true,

      campaignId,

      sent,

      failed,

      totalRecipients:
        activeSubscribers.length,

      status,
    });
  } catch (
    error
  ) {
    console.error(
      '[Newsletter Send]',
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? userFacingError(error)
            : 'Unable to send newsletter.',
      },
      {
        status:
          error instanceof Error &&
          /admin|unauthorized|forbidden/i.test(
            error.message
          )
            ? 403
            : 500,
      }
    );
  }
}
