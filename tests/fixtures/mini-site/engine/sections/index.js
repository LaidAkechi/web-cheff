// Fixture engine registry (not Mazicheff): proves src/core works with any set of sections.
import * as intro from './intro/index.js';
import * as faq from './faq/index.js';
import * as contact from './contact/index.js';
import * as legal from './legal/index.js';

export const registry = { intro, faq, contact, legal };
