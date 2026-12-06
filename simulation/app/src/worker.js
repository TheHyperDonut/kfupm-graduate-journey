// Runs full-night simulations off the main thread for the scenario comparison table.
import { runHeadless } from './engine.js';
import graduates from './data/mock_graduates.json';

self.onmessage = (e) => {
  const { configs } = e.data;
  configs.forEach((c, i) => {
    const res = runHeadless(c.cfg, graduates, (p) => self.postMessage({ type: 'progress', i, p, n: configs.length }));
    self.postMessage({ type: 'result', i, key: c.key, res });
  });
  self.postMessage({ type: 'done' });
};
