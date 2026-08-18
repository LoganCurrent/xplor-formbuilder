import {
  CUSTOM_COLUMNS,
  CUSTOM_HEADING,
  CUSTOM_TEXT,
  createCustomBlock,
  createDefaultLayout,
  insertBlockAfter,
  stringifyPageLayout,
} from '@/utils/landingPageLayout';

function createDemoLayout() {
  let layout = createDefaultLayout();
  const heading = createCustomBlock(CUSTOM_HEADING);
  heading.props.text = 'Welcome to camp';
  layout = insertBlockAfter(layout, 'sys-title', heading);

  const columns = createCustomBlock(CUSTOM_COLUMNS);
  const left = createCustomBlock(CUSTOM_TEXT);
  left.props.text = 'Weekday sessions';
  const right = createCustomBlock(CUSTOM_TEXT);
  right.props.text = 'Weekend sessions';
  columns.columns = [[left], [right]];
  layout = insertBlockAfter(layout, heading.id, columns);
  return layout;
}

export const DEMO_LANDING_PAGE_TEMPLATE = {
  id: 1,
  name: 'Demo template',
  fields: JSON.stringify([
    {
      key: 'key-logo',
      type: 'image',
      label: 'Logo Image',
      order: 0,
      default: '',
    },
    {
      key: 'key-logo-width',
      type: 'number',
      label: 'Logo Width',
      order: 1,
      default: 200,
      advanced: true,
    },
    {
      key: 'key-page-header-color',
      type: 'color',
      label: 'Page Header Color',
      order: 2,
      default: '#FFFFFF',
      advanced: true,
    },
    {
      key: 'key-page-color',
      type: 'color',
      label: 'Page Color',
      order: 3,
      default: '#4991b6',
    },
    {
      key: 'key-page-font-family',
      type: 'font-family',
      label: 'Font',
      order: 4,
      default: 'Avenir',
    },
  ]),
};

export const DEMO_LANDING_PAGE_CHECKOUT_FLOW = {
  id: 'demo',
  uuid: 'demo-landing-page',
  access: 'WRITE',
  settings: {
    name: 'Summer Camp Pass',
    description: 'Drop in any time this season. Drag in extra blocks on the left.',
    button_text: 'Buy now',
    button_color: '#ef0000',
    email: 'hello@example.com',
    phone: '555-0100',
    template: {
      'key-logo': '',
      'key-logo-width': '200',
      'key-page-header-color': '#FFFFFF',
      'key-page-color': '#4991b6',
      'key-page-font-family': 'Avenir',
      'key-page-layout': stringifyPageLayout(createDemoLayout()),
    },
  },
};
