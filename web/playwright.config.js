module.exports = {
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
}
