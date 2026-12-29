export type CustomerField = {
  key: string;
  label: string;
  type?:
    | "text"
    | "email"
    | "tel"
    | "url"
    | "number"
    | "textarea"
    | "select"
    | "checkbox";
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  options?: string[];
  help?: string;
};
export type CustomerStep = { title: string; fields: readonly CustomerField[] };
const field = (
  key: string,
  label: string,
  type: CustomerField["type"] = "text",
  required = true,
  extra: Partial<CustomerField> = {},
): CustomerField => ({ key, label, type, required, ...extra });
export const CUSTOMER_ACTIONS = {
  supplier_apply: {
    title: "Apply as a supplier",
    description: "Verify your email and send a supplier submission for review.",
    group: "Applications",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Your contact",
        fields: [
          field("contactName", "Contact name"),
          field("companyName", "Company name"),
          field("email", "Contact email", "email"),
          field("phone", "Phone with country code", "tel"),
          field("country", "Country"),
        ],
      },
      {
        title: "Your business",
        fields: [
          field("categories", "Product categories"),
          field("brands", "Brands you supply", "text", false),
          field("website", "Company website", "url", false),
          field("catalogUrl", "Catalog link", "url", false),
          field("distributionModel", "Distribution model", "select", true, {
            options: [
              "Manufacturer",
              "Distributor",
              "Wholesaler",
              "Brand",
              "Other",
            ],
          }),
        ],
      },
      {
        title: "Commercial details",
        fields: [
          field(
            "minimumOrderQuantity",
            "Minimum order quantity",
            "text",
            false,
          ),
          field("pricingModel", "Pricing model", "text", false),
          field("leadTimeDays", "Lead time in days", "number", false),
          field(
            "message",
            "Tell us about your supply business",
            "textarea",
            true,
            { minLength: 20 },
          ),
          field(
            "consent",
            "I agree to be contacted about this supplier application.",
            "checkbox",
            true,
            {
              help: "This submits an application for review; it does not create or approve an account.",
            },
          ),
        ],
      },
    ],
  },
  seller_apply: {
    title: "Apply for a seller account",
    description:
      "Complete the application here. An approved invitation is required to activate an account.",
    group: "Applications",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Contact information",
        fields: [
          field("fullName", "Full name"),
          field("businessName", "Business name"),
          field("businessEmail", "Business email", "email"),
          field("personalEmail", "Personal email", "email"),
          field("preferredContact", "Preferred contact email", "select", true, {
            options: ["business", "personal"],
          }),
          field("phone", "Phone with country code", "tel"),
        ],
      },
      {
        title: "Business address",
        fields: [
          field("country", "Country"),
          field("address", "Street address"),
          field("city", "City"),
          field("state", "State / province"),
          field("zipCode", "ZIP / postal code"),
          field("website", "Website", "url", false),
        ],
      },
      {
        title: "Partnership",
        fields: [
          field("businessType", "Business type", "select", true, {
            options: [
              "Manufacturer",
              "Distributor",
              "Wholesaler",
              "Brand",
              "Retailer",
              "Other",
            ],
          }),
          field("yearsInBusiness", "Years in business", "number", false),
          field("productCategories", "Product categories"),
          field("catalogUrl", "Catalog link", "url", false),
          field(
            "businessInformation",
            "Describe your business",
            "textarea",
            true,
            { minLength: 30 },
          ),
          field(
            "whyWorkWithAuronix",
            "Why work with Auronix?",
            "textarea",
            true,
            { minLength: 20 },
          ),
        ],
      },
      {
        title: "Review agreements",
        fields: [
          field(
            "contactAgreement",
            "I agree to be contacted about this application.",
            "checkbox",
          ),
          field(
            "sellerPolicyAgreement",
            "I have read and agree to the Seller Policy.",
            "checkbox",
            true,
            { help: "/seller/policy" },
          ),
        ],
      },
    ],
  },
  application_track: {
    title: "Track an application",
    description:
      "Verify an email from your seller application to see its current status.",
    group: "Applications",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Application details",
        fields: [
          field("trackingId", "Tracking ID"),
          field("email", "Application email", "email"),
          field("emailType", "Email type", "select", true, {
            options: ["business", "personal"],
          }),
        ],
      },
    ],
  },
  newsletter_subscribe: {
    title: "Subscribe to updates",
    description:
      "Choose your updates and confirm your email using a one-time code.",
    group: "Email preferences",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Your subscription",
        fields: [
          field("email", "Email address", "email"),
          field("name", "Name", "text", false),
          field("frequency", "Email frequency", "select", true, {
            options: ["weekly", "monthly", "important_only"],
          }),
          field("company", "Company news", "checkbox", false),
          field("sourcing", "Sourcing updates", "checkbox", false),
          field("sellers", "Seller updates", "checkbox", false),
          field("suppliers", "Supplier updates", "checkbox", false),
          field(
            "consent",
            "I want to receive the Auronix updates selected above.",
            "checkbox",
          ),
        ],
      },
    ],
  },
  newsletter_unsubscribe: {
    title: "Unsubscribe from updates",
    description: "Verify your email and stop newsletter messages.",
    group: "Email preferences",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Your email",
        fields: [
          field("email", "Email address", "email"),
          field("reason", "Reason (optional)", "select", false, {
            options: [
              "prefer_not_to_say",
              "too_many_emails",
              "not_relevant",
              "privacy_concerns",
              "never_signed_up",
            ],
          }),
        ],
      },
    ],
  },
  newsletter_preferences: {
    title: "Change email preferences",
    description:
      "Adjust the topics and frequency for your verified newsletter address.",
    group: "Email preferences",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Your preferences",
        fields: [
          field("email", "Email address", "email"),
          field("frequency", "Email frequency", "select", true, {
            options: ["weekly", "monthly", "important_only"],
          }),
          field("company", "Company news", "checkbox", false),
          field("sourcing", "Sourcing updates", "checkbox", false),
          field("sellers", "Seller updates", "checkbox", false),
          field("suppliers", "Supplier updates", "checkbox", false),
        ],
      },
    ],
  },
  email_me: {
    title: "Email me a copy",
    description: "Review a message and send it to your verified email.",
    group: "Email & support",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Your email draft",
        fields: [
          field("email", "Your email", "email"),
          field("subject", "Subject", "text", true, { maxLength: 160 }),
          field("message", "Email message", "textarea", true, {
            minLength: 10,
            maxLength: 6000,
          }),
        ],
      },
    ],
  },
  support_create: {
    title: "Contact the support team",
    description:
      "Create a support ticket and email the team. You receive a copy.",
    group: "Email & support",
    mode: "write",
    account: false,
    steps: [
      {
        title: "Your support request",
        fields: [
          field("name", "Your name"),
          field("email", "Reply email", "email"),
          field("category", "Category", "select", true, {
            options: [
              "General Inquiry",
              "Account Issue",
              "Technical Support",
              "Partnership",
              "Seller Support",
              "Other",
            ],
          }),
          field("subject", "Subject", "text", true, { maxLength: 150 }),
          field("message", "Message", "textarea", true, {
            minLength: 10,
            maxLength: 5000,
          }),
        ],
      },
    ],
  },
  support_reply: {
    title: "Reply to my ticket",
    description: "Add a message to a ticket belonging to your account.",
    group: "Email & support",
    mode: "write",
    account: true,
    steps: [
      {
        title: "Your reply",
        fields: [
          field("ticketId", "Ticket ID"),
          field("message", "Reply", "textarea", true, { maxLength: 5000 }),
        ],
      },
    ],
  },
  support_close: {
    title: "Close my ticket",
    description: "Close your own support ticket after reviewing the change.",
    group: "Email & support",
    mode: "write",
    account: true,
    steps: [{ title: "Your ticket", fields: [field("ticketId", "Ticket ID")] }],
  },
  support_reopen: {
    title: "Reopen my ticket",
    description: "Reopen your own support ticket for a follow-up.",
    group: "Email & support",
    mode: "write",
    account: true,
    steps: [{ title: "Your ticket", fields: [field("ticketId", "Ticket ID")] }],
  },
  profile_update: {
    title: "Update my profile",
    description: "Update your contact and business information.",
    group: "My account",
    mode: "write",
    account: true,
    steps: [
      {
        title: "Your profile",
        fields: [
          field("displayName", "Display name"),
          field("businessName", "Business name", "text", false),
          field("phone", "Phone", "tel", false),
          field("website", "Website", "url", false),
        ],
      },
    ],
  },
  product_draft: {
    title: "Add a product draft",
    description: "Save a draft in your seller workspace for later review.",
    group: "Seller workspace",
    mode: "write",
    account: true,
    steps: [
      {
        title: "Product details",
        fields: [
          field("name", "Product name"),
          field("sku", "SKU", "text", false),
          field("category", "Category", "text", false),
          field("description", "Description", "textarea", false, {
            maxLength: 2000,
          }),
        ],
      },
    ],
  },
  catalog_add: {
    title: "Add a catalog",
    description: "Connect a catalog link to your seller workspace.",
    group: "Seller workspace",
    mode: "write",
    account: true,
    steps: [
      {
        title: "Catalog details",
        fields: [
          field("name", "Catalog name"),
          field("url", "Catalog URL", "url"),
          field("description", "Description", "textarea", false, {
            maxLength: 2000,
          }),
        ],
      },
    ],
  },
  my_profile: {
    title: "View my profile",
    description: "Read your own account details.",
    group: "My account",
    mode: "read",
    account: true,
    steps: [],
  },
  my_application: {
    title: "My account application",
    description: "View the application linked to your seller account.",
    group: "My account",
    mode: "read",
    account: true,
    steps: [],
  },
  my_tickets: {
    title: "My support tickets",
    description: "See your own support conversations and their references.",
    group: "My account",
    mode: "read",
    account: true,
    steps: [],
  },
  my_products: {
    title: "My product drafts",
    description: "View products in your own seller workspace.",
    group: "Seller workspace",
    mode: "read",
    account: true,
    steps: [],
  },
  my_catalogs: {
    title: "My catalogs",
    description: "View catalogs connected to your own seller workspace.",
    group: "Seller workspace",
    mode: "read",
    account: true,
    steps: [],
  },
  my_notifications: {
    title: "My notifications",
    description: "Read recent notifications for your own account.",
    group: "My account",
    mode: "read",
    account: true,
    steps: [],
  },
} as const satisfies Record<
  string,
  {
    title: string;
    description: string;
    group: string;
    mode: "read" | "write";
    account: boolean;
    steps: readonly CustomerStep[];
  }
>;
export type CustomerActionKind = keyof typeof CUSTOMER_ACTIONS;
export const CUSTOMER_ACTION_KINDS = Object.keys(
  CUSTOMER_ACTIONS,
) as CustomerActionKind[];
export function isCustomerActionKind(
  value: unknown,
): value is CustomerActionKind {
  return typeof value === "string" && Object.hasOwn(CUSTOMER_ACTIONS, value);
}
export function customerActionSteps(
  kind: CustomerActionKind,
): readonly CustomerStep[] {
  return CUSTOMER_ACTIONS[kind].steps as unknown as readonly CustomerStep[];
}
/**
 * A mention is not consent. Only offer a workflow for an unambiguous
 * request. Explanations, questions, quoted commands and mixed intent
 * continue through the regular chat path.
 */
export function suggestCustomerAction(text: string): CustomerActionKind | null {
  const input=text.normalize("NFKC").replace(/’/g,"'").trim().toLowerCase();
  if (!input || input.length>360 || /[?؟\n\r;"“”\x60]/.test(input)) return null;
  const command=input.replace(/\s+/g," ")
    .replace(/^(?:hi|hey|hello|aio|bro)[,!: ]+/, "")
    .replace(/^(?:please|pls|kindly)[, ]+/, "")
    .replace(/^(?:i (?:want|need|would like|am ready) to|i'd like to|i'm ready to|let's) /, "")
    .replace(/^(?:please|pls|kindly) /, "")
    .replace(/[.!]+$/,"").replace(/,? (?:please|pls|thanks|now)$/,"").trim();
  if (/\b(?:how|why|what|when|where|which|whether|who|explain|steps?|instructions?|tutorial|example|meaning|requirements?|difference|information|guide|about|if|unless|before|after|instead|but|or|not|never|don't|dont|can't|cannot|won't|without|failed|broken|error|problem|policy|kya|kaise|kyun|kaisay)\b/.test(command)) return null;
  // Optional contact detail is used only after a deliberate click on the action.
  const s=command.replace(/(?: (?:at|for|using|to|with))? [^\s@]+@[^\s@]+\.[^\s@]+$/,"");
  if (/^(?:unsubscribe|unsubcribe)(?: me)?(?: from (?:the |your |auronix )?(?:newsletter|updates|emails|marketing emails))?$/.test(s) ||
      /^stop (?:the |my )?(?:newsletter|marketing emails|updates)$/.test(s)) return "newsletter_unsubscribe";
  if (/^(?:subscribe|subcribe|sign)(?: me)?(?: up)? (?:to|for) (?:your |the |auronix )?(?:email )?(?:newsletter|updates)$/.test(s) || s==="subscribe me") return "newsletter_subscribe";
  if (/^(?:change|update|manage|edit|open) (?:my )?(?:newsletter|email|subscription) (?:preferences|topics|frequency|settings)$/.test(s)) return "newsletter_preferences";
  if (/^(?:track|check|look up|show me) (?:the )?(?:status of )?(?:my |a |the )?(?:seller |supplier )?application(?: status)?(?: [a-z0-9-]*\d[a-z0-9-]*)?$/.test(s)) return "application_track";
  if (/^(?:show|open|view|look up|see)(?: me)? my (?:seller |account )?application$/.test(s)) return "my_application";
  const apply=s.match(/^(?:(?:apply|register|sign up|sign me up|apply for me)(?: as| for| to become| to be)?|become|be|(?:start|submit|open|fill out|begin)(?: my| the)?)\s+(?:an? )?(supplier|vendor|seller)(?: account| application| registration| application form| form)?(?: with auronix| on auronix| for me)?$/);
  if (apply) return apply[1]==="seller"?"seller_apply":"supplier_apply";
  if (/^(?:close|resolve|reopen|reply to|respond to|add a message to) (?:my |the )?(?:support )?(?:ticket|request)(?: #?[\w-]*\d[\w-]*)?$/.test(s)) {
    if(s.startsWith("reopen"))return "support_reopen";
    return /^(?:close|resolve)/.test(s)?"support_close":"support_reply";
  }
  if (/^(?:contact|email|message|reach) (?:the |your |auronix )?(?:support|support team|team|customer support)$/.test(s) ||
    /^(?:open|start|create|file|raise|submit) (?:a |an |new |a new )?(?:(?:support )?ticket|support request)$/.test(s)) return "support_create";
  if (/^(?:email|mail|send) (?:me|myself)(?: (?:a |the |this |your |my |that |last )?(?:copy|answer|reply|response|transcript|conversation|chat|it|this|that|summary)(?: of (?:this|the|our) (?:chat|answer|conversation))?)?$/.test(s)) return "email_me";
  if (/^(?:change|edit|update) my (?:profile|phone(?: number)?|business name|display name)$/.test(s)) return "profile_update";
  if (/^(?:add|create|save|start) (?:a |my )?(?:new )?(?:product|listing)(?: draft)?$/.test(s)) return "product_draft";
  if (/^(?:add|connect|upload) (?:a |my |the )?(?:new )?catalog(?:ue)?$/.test(s)) return "catalog_add";
  const read=s.match(/^(?:show|see|list|check|view|open|display)(?: me)? my (.+)$/);
  if(!read) return null;
  switch(read[1]){
    case "tickets": case "support tickets": case "support requests": case "support conversations": return "my_tickets";
    case "products": case "drafts": case "product drafts": case "listings": return "my_products";
    case "catalogs": case "catalogues": return "my_catalogs";
    case "notifications": return "my_notifications";
    case "profile": case "account details": return "my_profile";
    default:return null;
  }
}

/** Serialize only fields defined for this action; UI defaults may include other forms' values. */
export function customerActionPayload(kind: CustomerActionKind, draft: Record<string, unknown>) {
  const fields = customerActionSteps(kind).flatMap(step => step.fields.map(field => field.key));
  return Object.fromEntries(fields.filter(key => Object.prototype.hasOwnProperty.call(draft, key)).map(key => [key, draft[key]]));
}
