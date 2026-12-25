import { defineConfig } from 'vite';

// Run api/github-stats.js locally during `npm run dev` without needing `vercel login`.
function localApiPlugin() {
  return {
    name: 'local-api-plugin',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/github-stats', async (req, res) => {
        try {
          const { default: handler } = await import('./api/github-stats.js');
          res.status = code => {
            res.statusCode = code;
            return res;
          };
          res.json = data => {
            if (!res.getHeader('Content-Type')) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
            }
            res.end(JSON.stringify(data));
            return res;
          };
          await handler(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Local API error', detail: err.message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [localApiPlugin()],
  build: {
    outDir: 'dist',
  },
});
