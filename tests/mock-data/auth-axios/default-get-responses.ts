import type { RouteHandler } from './types';

export const EMPTY_ORGANIZATION_GET_RESPONSES: Record<
  string,
  unknown | RouteHandler
> = {
  accounts: { account: { metadata: '{}' } },
  'accounts/available-categories': { categories: [] },
  'accounts/team': { members: {} },
  'accounts/integrations': { integrations: [] },
  'accounts/account-email-metadata': { account_emails_metadata: null },
  'accounts/mindbody/pricing-options': { pricing_options: [] },
  'accounts/mindbody/products': { products: [] },
  'accounts/mindbody/contracts': { contracts: [] },
  'accounts/mindbody/pricing-options-packages': { pricing_options: [] },
  'accounts/mindbody/service-categories': { service_categories: [] },
  'accounts/mindbody/revenue-categories': { revenue_categories: [] },
  'accounts/mindbody/classes': { classes: [], statuses: [] },
  'accounts/mindbody/enrollments': { enrollments: [] },
  'accounts/mindbody/staff-names': { staff_names: [] },
  'accounts/mindbody/staffes': { staffes: [] },
  'accounts/mindbody/class-times': { class_times: [] },
  'accounts/mindbody/memberships': {
    membership_types: [],
    membership_statuses: [],
  },
  'accounts/mindbody/indexes': { indexes: [] },
  'accounts/past-sent-emails': { past_emails: [] },
  'accounts/assets': (_url, config) => {
    const params = (config as { params?: { type?: string } })?.params;
    if (params?.type === 'links') {
      return { saved_links: [] };
    }
    return { images: [], folders: [] };
  },
  'accounts/billing': { subscription: { none: true } },
  'accounts/admin-billing': { subscriptions: [], customer_url: '' },
  'accounts/children': { children: [] },
  'accounts/mindbody/activation-code': { url: '', code: '' },
  'accounts/twilio-data': { phones: [], total: [], stats: { monthly: [] } },
  'accounts/task-reporting': { stats: [] },
  'account-user/user-group': { user_groups: [] },
  'accounts/pike13/staff-members': { staffes: [] },
  'accounts/pike13/payment-options': { payment_options: [] },
  'accounts/pike13/service-names': { service_names: [] },
  'accounts/pike13/events': { events: [] },
  'accounts/pike13/person-plans': { plans: [] },
  'accounts/pike13/plan-types': { types: [] },
  'accounts/pike13/plan-categories': { categories: [] },
  'accounts/pike13/source-names': { source_names: [] },
  'accounts/pike13/products': { products: [] },
};

export const EMPTY_INTEGRATIONS_GET_RESPONSES: Record<string, unknown> = {
  ...EMPTY_ORGANIZATION_GET_RESPONSES,
  'accounts/marianatek/credits': { credits: [] },
  'accounts/marianatek/linked-locations': { locations: [] },
  'accounts/marianatek/class-times': { class_times: [] },
  'accounts/marianatek/memberships': { memberships: [] },
  'accounts/marianatek/class-types': { class_types: [] },
  'accounts/marianatek/instructors': { instructors: [] },
  'accounts/marianatek/user-tags': { user_tags: [] },
  'accounts/marianatek/products': { products: [] },
  'accounts/marianatek/product-classes': { product_classes: [] },
  'accounts/marianatek/visit-statuses': { visit_statuses: [] },
  'accounts/marianatek/membership-statuses': { membership_statuses: [] },
  'accounts/marianatek/gateways': { gateways: [] },
  'accounts/marianatek/discounts': { discounts: [] },
  'accounts/marianatek/child-products': { parent_data: [] },
  'accounts/pike13/product-types': { types: [] },
  'accounts/pike13/product-categories': { categories: [] },
  'accounts/pike13/service-locations': { locations: [] },
  'accounts/pike13/plan-products': { plans: [] },
  'accounts/pike13/custom-fields': { fields: [] },
  'accounts/vimeo/statuses': { statuses: [] },
  'accounts/vimeo/products': { products: [] },
  'accounts/assets/pdfs': { pdfs: [] },
  'accounts/merge-tags/discounts': { merge_tags: [] },
  'accounts/franchise/data-types': { parent_data: [] },
  'accounts/mindbody/referral-types': { referral_types: [] },
  'accounts/turf-timeline': { turfed: false },
  'accounts/franchise/child-data': { child_data: [] },
  'v2/accounts/contacts/count': { data: { total_todays_contacts_count: 0 } },
  'v2/accounts/contacts': {
    data: [],
    meta: { total: 0, per_page: 10, last_page: 1 },
  },
};
