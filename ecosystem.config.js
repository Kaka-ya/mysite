module.exports = {
  apps: [
    {
      name: 'campus-ticketing-api',
      script: './src/server.js',
      cwd: './server',
      // 利用可用 CPU 最大核心數（若在容器環境受限可設置固定數字如 2 或 4）
      instances: 'max',
      exec_mode: 'cluster',

      // 記憶體保護機制：單進程超過 1024MB 記憶體洩漏時自動重啟
      max_memory_restart: '1024M',

      // 平滑重啟與優雅停機設定 (Graceful Shutdown)
      wait_ready: true,            // 等候 process.send('ready') 通知
      listen_timeout: 10000,       // 接收 SIGINT/SIGTERM 後等待未結事務最多 10 秒
      kill_timeout: 5000,          // 強制終止前的緩衝時間

      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: 5000,
      },

      // 異常崩潰自動重啟策略
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',

      // 日誌合併與格式化
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
    },
  ],
};

