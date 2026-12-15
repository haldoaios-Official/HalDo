  const button=welcome.locator('.h161-button').first();
  await button.waitFor({state:'visible',timeout:10000});
  // The welcome button's decorative hover lift can make a pointer-based
  // Playwright click chase a moving target. The test only needs to exercise
  // the real bound click handler; it is not a hit-testing test.
  await button.evaluate(element=>element.click());
  await welcome.waitFor({state:'detached',timeout:10000});
