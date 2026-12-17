const target = process.env.HOMELAB_URL;

export default target
  ? {
      '/api': { target, changeOrigin: true },
      '/config.json': { target, changeOrigin: true },
    }
  : {};
