const fs = require('fs');
const path = require('path');

const dataPath = path.join(__dirname, 'data');
const scoresPath = path.join(dataPath, 'scores.json');

if (!fs.existsSync(dataPath)) {
    fs.mkdirSync(dataPath, { recursive: true });
}

function loadScores() {
    if (!fs.existsSync(scoresPath)) {
        return [];
    }
    try {
        const data = fs.readFileSync(scoresPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('读取成绩文件失败:', error);
        return [];
    }
}

function saveScores(scores) {
    try {
        fs.writeFileSync(scoresPath, JSON.stringify(scores, null, 2), 'utf-8');
    } catch (error) {
        console.error('保存成绩文件失败:', error);
        throw error;
    }
}

function saveScore(playerName, avgTime, individualScores) {
    const scores = loadScores();
    const newScore = {
        id: Date.now(),
        player_name: playerName || '匿名玩家',
        avg_reaction_time: avgTime,
        created_at: new Date().toISOString(),
        individual_scores: JSON.stringify(individualScores)
    };
    scores.unshift(newScore);
    
    if (scores.length > 100) {
        scores.splice(100);
    }
    
    saveScores(scores);
    return newScore.id;
}

function getRecentScores(limit = 10) {
    const scores = loadScores();
    return scores.slice(0, limit);
}

module.exports = {
    saveScore,
    getRecentScores
};
