import test from 'node:test';
import assert from 'node:assert/strict';
import { formatVariantLabel, sortVariantEntries } from '../../client/src/lib/variantLabels.js';

test('variant labels preserve the control and both Flagsmith/internal variant keys', () => {
  assert.equal(formatVariantLabel('control'), 'Variant A (Control)');
  assert.equal(formatVariantLabel('prefilled'), 'Variant B');
  assert.equal(formatVariantLabel('variant_b'), 'Variant B');
  assert.equal(formatVariantLabel('variant_c'), 'Variant C');
  assert.equal(formatVariantLabel('other_variant'), 'other variant');
  assert.deepEqual(
    sortVariantEntries([
      ['variant_c', 57],
      ['variant_b', 53],
      ['control', 65],
    ]),
    [
      ['control', 65],
      ['variant_b', 53],
      ['variant_c', 57],
    ],
  );
});
