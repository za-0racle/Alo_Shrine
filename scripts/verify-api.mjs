import posts from '../api/posts.js';
import contact from '../api/contact.js';
import session from '../api/admin/session.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });

let res = response();
await posts({ method: 'GET', query: {} }, res);
if (res.code !== 200 || !Array.isArray(res.body.posts)) throw new Error('Published posts API unavailable');
res = response();
await session({ method: 'GET', headers: {} }, res);
if (res.code !== 401) throw new Error('Unauthenticated admin request was not rejected');
if (process.env.CONTACT_API_ENABLED === 'true') throw new Error('Contact endpoint must remain disabled');
res = response();
await contact({ method: 'POST', body: {} }, res);
if (res.code !== 503) throw new Error('Contact endpoint is not disabled');
console.log('Published posts API, unauthenticated admin denial and disabled contact endpoint passed.');
