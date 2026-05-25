const express = require('express');
const cors = require('cors');
const path = require('path');
const { saveScore, getRecentScores } = require('./database');

const app = express();
const PORT = 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API路由
app.get('/api/scores', (req, res) => {
  try {
    const scores = getRecentScores(10);
    res.json({ success: true, data: scores });
  } catch (error) {
    console.error('获取成绩失败:', error);
    res.status(500).json({ success: false, message: '获取成绩失败' });
  }
});

app.post('/api/scores', (req, res) => {
  try {
    const { playerName, avgTime, individualScores } = req.body;
    
    if (!avgTime || !Array.isArray(individualScores) || individualScores.length !== 10) {
      return res.status(400).json({ success: false, message: '数据格式错误' });
    }
    
    const id = saveScore(playerName, avgTime, individualScores);
    res.json({ success: true, data: { id, playerName, avgTime, individualScores } });
  } catch (error) {
    console.error('保存成绩失败:', error);
    res.status(500).json({ success: false, message: '保存成绩失败' });
  }
});

// 首页路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`反应点击测速游戏服务器已启动: http://localhost:${PORT}`);
  console.log(`按 Ctrl+C 停止服务器`);
});
