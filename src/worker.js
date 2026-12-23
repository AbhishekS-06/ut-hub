import { syncFeed } from './sync.js';

export default {
  scheduled: (_event, env) => syncFeed(env.DB, env.CANVAS_FEED_URL),
};
