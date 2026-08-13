#!/usr/bin/env node

const glob = require('glob');
const { readFileSync } = require('fs');

// List of disallowed Element UI tags
const disallowedTags = [
  'el-alert',
  'el-button',
  'el-card',
  'el-checkbox',
  'el-col',
  'el-collapse',
  'el-collapse-item',
  'el-color-picker',
  'el-date-picker',
  'el-dialog',
  'el-dropdown',
  'el-dropdown-menu',
  'el-dropdown-item',
  'el-input-number',
  'el-input',
  'el-pagination',
  'el-popover',
  'el-radio',
  'el-radio-group',
  'el-row',
  'el-select',
  'el-switch',
  'el-table',
  'el-table-column',
  'el-tabs',
  'el-tooltip',
  'el-upload',
];

(async () => {
  try {
    // Get all Vue, JS, and TS files under src/
    // exclue src/components/lib/ folder
    const files = await new Promise((resolve, reject) => {
      glob(
        'src/**/*.{vue,js,ts}',
        { ignore: 'src/components/lib/**/*' },
        (err, matches) => {
          if (err) reject(err);
          else resolve(matches);
        }
      );
    });

    let found = false;

    for (const file of files) {
      const content = readFileSync(file, 'utf8');

      // Check each disallowed tag
      for (const tag of disallowedTags) {
        const regex = new RegExp(`<${tag}\\b`, 'g'); // \b ensures we match the tag properly
        if (regex.test(content)) {
          console.error(`❌ Found <${tag}> instance in: ${file}`);
          found = true;
        }
      }
    }

    if (found) {
      console.error(
        'Please replace all disallowed Element UI components with appropriate alternatives.'
      );
      process.exit(1);
    } else {
      console.log(
        '✅ No disallowed Element UI components found in the codebase.'
      );
      process.exit(0);
    }
  } catch (err) {
    console.error('Error while checking files:', err);
    process.exit(1);
  }
})();
