import fs from 'fs';
import path from 'path';
import {
  toBrandbotConditionPayload,
  toBrandbotSegmentRules,
  toXhbConditionPayload,
  toXhbSegmentRules,
} from '@/utils/condition-rule-mapper';

type GoldenFixture = {
  fieldType: string;
  description: string;
  brandbot: Record<string, unknown>;
  xhb: Record<string, unknown>;
  xhbAfterLoadFromBrandbot: Record<string, unknown>;
  brandbotAfterSaveFromXhb: Record<string, unknown>;
};

const FIXTURES_DIR = path.join(__dirname, '../../fixtures/segment-rules');

const FIELD_TYPES = [
  'existence',
  'multiselect',
  'count',
  'select',
  'timeframe',
] as const;

function loadFixture(fieldType: string): GoldenFixture {
  const filePath = path.join(FIXTURES_DIR, `${fieldType}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as GoldenFixture;
}

describe('condition-rule-mapper', () => {
  const steps = [
    {
      type: 'existence',
      step: 1,
      external_id: 'has_email',
      selected_option: 'true',
    },
  ];

  const brandbotCondition = {
    uuid: 'UIA' as const,
    frontend: true as const,
    vendor_condition_template_uuid: 'template-abc',
    vendor_condition_template_version_uuid: 'version-xyz',
    steps,
  };

  const xhbCondition = {
    uuid: 'template-abc',
    version_uuid: 'version-xyz',
    steps,
  };

  describe('toBrandbotConditionPayload', () => {
    it('maps XHB uuid/version_uuid to BrandBot vendor_* fields', () => {
      expect(toBrandbotConditionPayload(xhbCondition)).toEqual({
        uuid: 'UIA',
        frontend: true,
        vendor_condition_template_uuid: 'template-abc',
        vendor_condition_template_version_uuid: 'version-xyz',
        steps,
      });
    });

    it('preserves already-BrandBot shaped conditions', () => {
      expect(toBrandbotConditionPayload(brandbotCondition)).toEqual(
        brandbotCondition
      );
    });

    it('prefers vendor_* fields when both shapes are present', () => {
      expect(
        toBrandbotConditionPayload({
          uuid: 'wrong-template',
          version_uuid: 'wrong-version',
          vendor_condition_template_uuid: 'template-abc',
          vendor_condition_template_version_uuid: 'version-xyz',
          steps,
        })
      ).toEqual(brandbotCondition);
    });

    it('throws when template or version UUID is missing', () => {
      expect(() =>
        toBrandbotConditionPayload({ uuid: 'template-only', steps })
      ).toThrow(/missing template or version UUID/);
    });

    it('preserves step metadata on save for future API alignment', () => {
      expect(
        toBrandbotConditionPayload({
          uuid: 'template-abc',
          version_uuid: 'version-xyz',
          steps: [
            {
              type: 'existence',
              step: 1,
              external_id: 'has_email',
              selected_option: 'is_null',
              metadata: { label: 'Has email' },
            },
          ],
        })
      ).toEqual({
        uuid: 'UIA',
        frontend: true,
        vendor_condition_template_uuid: 'template-abc',
        vendor_condition_template_version_uuid: 'version-xyz',
        steps: [
          {
            type: 'existence',
            step: 1,
            external_id: 'has_email',
            selected_option: 'is_null',
            metadata: { label: 'Has email' },
          },
        ],
      });
    });
  });

  describe('toXhbConditionPayload', () => {
    it('maps BrandBot vendor_* fields to XHB uuid/version_uuid', () => {
      expect(toXhbConditionPayload(brandbotCondition)).toEqual(xhbCondition);
    });

    it('preserves already-XHB shaped conditions', () => {
      expect(toXhbConditionPayload(xhbCondition)).toEqual(xhbCondition);
    });

    it('adds value on multiselect selected_value entries for XHB', () => {
      expect(
        toXhbConditionPayload({
          ...brandbotCondition,
          steps: [
            {
              type: 'multiselect',
              selected_option: 'include',
              selected_value: [{ id: 1, name: 'Value 1' }],
            },
          ],
        })
      ).toEqual({
        uuid: 'template-abc',
        version_uuid: 'version-xyz',
        steps: [
          {
            type: 'multiselect',
            selected_option: 'include',
            selected_value: [{ id: 1, name: 'Value 1', value: 1 }],
          },
        ],
      });
    });

    it('throws when template or version UUID is missing', () => {
      expect(() =>
        toXhbConditionPayload({ uuid: 'UIA', frontend: true, steps })
      ).toThrow(/missing template or version UUID/);
    });
  });

  describe('toBrandbotConditionPayload multiselect selected_value', () => {
    it('adds id from value when BrandBot id is missing', () => {
      expect(
        toBrandbotConditionPayload({
          uuid: 'template-abc',
          version_uuid: 'version-xyz',
          steps: [
            {
              type: 'multiselect',
              selected_option: 'include',
              selected_value: [{ name: 'Value 1', value: 1 }],
            },
          ],
        })
      ).toEqual({
        uuid: 'UIA',
        frontend: true,
        vendor_condition_template_uuid: 'template-abc',
        vendor_condition_template_version_uuid: 'version-xyz',
        steps: [
          {
            type: 'multiselect',
            selected_option: 'include',
            selected_value: [{ name: 'Value 1', value: 1, id: 1 }],
          },
        ],
      });
    });
  });

  describe('toBrandbotSegmentRules / toXhbSegmentRules', () => {
    it('filters null conditions on save mapping', () => {
      expect(
        toBrandbotSegmentRules([
          { condition: null },
          { condition: xhbCondition },
        ])
      ).toEqual([{ condition: brandbotCondition }]);
    });

    it('maps rules both directions', () => {
      const brandbotRules = [{ uid: '1', condition: brandbotCondition }];
      const xhbRules = toXhbSegmentRules(brandbotRules);

      expect(xhbRules).toEqual([{ uid: '1', condition: xhbCondition }]);
      expect(toBrandbotSegmentRules(xhbRules)).toEqual([
        { condition: brandbotCondition },
      ]);
    });
  });

  describe('golden-file round-trip per field type', () => {
    it.each(FIELD_TYPES)(
      '%s: BrandBot → XHB matches golden load shape',
      (fieldType) => {
        const fixture = loadFixture(fieldType);
        const mapped = toXhbConditionPayload(fixture.brandbot);
        expect(mapped).toEqual(fixture.xhbAfterLoadFromBrandbot);
      }
    );

    it.each(FIELD_TYPES)(
      '%s: XHB → BrandBot preserves metadata and matches golden save shape',
      (fieldType) => {
        const fixture = loadFixture(fieldType);
        const mapped = toBrandbotConditionPayload(fixture.xhb);
        expect(mapped).toEqual(fixture.brandbotAfterSaveFromXhb);
      }
    );

    it.each(FIELD_TYPES)(
      '%s: BrandBot → XHB → BrandBot is stable (identity after normalize)',
      (fieldType) => {
        const fixture = loadFixture(fieldType);
        const roundTrip = toBrandbotConditionPayload(
          toXhbConditionPayload(fixture.brandbot)
        );

        // Multiselect gains `value` on load; after save that stays.
        // Existence/count/select/timeframe round-trip to brandbot golden.
        if (fieldType === 'multiselect') {
          expect(roundTrip).toEqual({
            ...fixture.brandbot,
            steps: [
              {
                ...(fixture.brandbot.steps as Record<string, unknown>[])[0],
                selected_value: [
                  { id: 42, name: 'Downtown Studio', value: 42 },
                  { id: 99, name: 'Uptown Studio', value: 99 },
                ],
              },
            ],
          });
        } else {
          expect(roundTrip).toEqual(fixture.brandbot);
        }
      }
    );

    it.each(FIELD_TYPES)(
      '%s: segment rule wrappers round-trip via toXhb/toBrandbotSegmentRules',
      (fieldType) => {
        const fixture = loadFixture(fieldType);
        const brandbotRules = [{ uid: 'rule-1', condition: fixture.brandbot }];
        const xhbRules = toXhbSegmentRules(brandbotRules);

        expect(xhbRules).toEqual([
          {
            uid: 'rule-1',
            condition: fixture.xhbAfterLoadFromBrandbot,
          },
        ]);

        expect(toBrandbotSegmentRules(xhbRules)).toEqual([
          {
            condition: toBrandbotConditionPayload(
              fixture.xhbAfterLoadFromBrandbot
            ),
          },
        ]);
      }
    );
  });
});
