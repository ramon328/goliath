import { test, expect } from '@jest/globals';
import { createReporter } from '../../lib/reporter.js';

test('disabled reporter preserves the complete lifecycle interface', async () => {
  const reporter = createReporter({ crashReportEnabled: false });
  expect(() => reporter.startWatchdog(1000, () => ({}))).not.toThrow();
  expect(() => reporter.trackRoute('GET /health')).not.toThrow();
  expect(() => reporter.resetNativeMemBaseline()).not.toThrow();
  await expect(reporter.reportCrash(new Error('ignored'))).resolves.toBeUndefined();
  await expect(reporter.reportHang('test', 1)).resolves.toBeUndefined();
  await expect(reporter.reportStuckLoop({})).resolves.toBeUndefined();
  expect(() => reporter.stop()).not.toThrow();
});
