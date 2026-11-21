export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/google5cf1ad9ed0993738.html') {
      return new Response('google-site-verification: google5cf1ad9ed0993738.html', {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
