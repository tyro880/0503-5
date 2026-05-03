const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 9000;

app.use(cors());
app.use(express.json());

app.get('/api/records', (req, res) => {
  const { type, sort } = req.query;
  
  let query = 'SELECT * FROM records WHERE 1=1';
  const params = [];
  
  if (type) {
    query += ' AND type = ?';
    params.push(type);
  }
  
  if (sort === 'desc') {
    query += ' ORDER BY rating DESC';
  } else if (sort === 'asc') {
    query += ' ORDER BY rating ASC';
  } else {
    query += ' ORDER BY created_at DESC';
  }
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/records/:id', (req, res) => {
  const { id } = req.params;
  
  const query = 'SELECT * FROM records WHERE id = ?';
  
  db.get(query, [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: '记录不存在' });
      return;
    }
    
    res.json(row);
  });
});

app.get('/api/stats', (req, res) => {
  const totalQuery = 'SELECT COUNT(*) as total FROM records';
  const completedQuery = "SELECT COUNT(*) as completed FROM records WHERE status = '已看完'";
  
  db.get(totalQuery, (err, totalRow) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    db.get(completedQuery, (err, completedRow) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      res.json({
        total: totalRow.total,
        completed: completedRow.completed
      });
    });
  });
});

app.get('/api/stats/detailed', (req, res) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const daysInMonth = new Date(year, today.getMonth() + 1, 0).getDate();
  
  const dailyCompletionsQuery = `
    SELECT 
      strftime('%d', created_at) as day,
      COUNT(*) as count
    FROM records 
    WHERE status = '已看完' 
      AND strftime('%Y-%m', created_at) = ?
    GROUP BY strftime('%d', created_at)
    ORDER BY day
  `;
  
  const typeDistributionQuery = `
    SELECT type, COUNT(*) as count
    FROM records
    GROUP BY type
    ORDER BY count DESC
  `;
  
  const ratingDistributionQuery = `
    SELECT rating, COUNT(*) as count
    FROM records
    GROUP BY rating
    ORDER BY rating
  `;
  
  const inProgressQuery = `
    SELECT * 
    FROM records 
    WHERE status = '进行中'
  `;
  
  const yearMonth = `${year}-${month}`;
  
  const result = {
    dailyCompletions: [],
    typeDistribution: [],
    ratingDistribution: [],
    inProgress: [],
    daysInMonth: daysInMonth
  };
  
  db.all(dailyCompletionsQuery, [yearMonth], (err, dailyRows) => {
    if (err) {
      console.error('查询每日完成量失败:', err);
    } else {
      const dailyMap = {};
      dailyRows.forEach(row => {
        dailyMap[parseInt(row.day)] = row.count;
      });
      
      for (let i = 1; i <= daysInMonth; i++) {
        result.dailyCompletions.push({
          day: i,
          count: dailyMap[i] || 0
        });
      }
    }
    
    db.all(typeDistributionQuery, (err, typeRows) => {
      if (err) {
        console.error('查询类型分布失败:', err);
      } else {
        result.typeDistribution = typeRows;
      }
      
      db.all(ratingDistributionQuery, (err, ratingRows) => {
        if (err) {
          console.error('查询评分分布失败:', err);
        } else {
          const ratingMap = {};
          ratingRows.forEach(row => {
            ratingMap[row.rating] = row.count;
          });
          
          for (let i = 1; i <= 5; i++) {
            result.ratingDistribution.push({
              rating: i,
              count: ratingMap[i] || 0
            });
          }
        }
        
        db.all(inProgressQuery, (err, inProgressRows) => {
          if (err) {
            console.error('查询进行中项目失败:', err);
          } else {
            result.inProgress = inProgressRows.map(record => {
              let total = null;
              let current = null;
              
              if (record.type === '书') {
                total = record.total_pages;
                current = record.current_page;
              } else if (record.type === '影') {
                total = record.total_episodes;
                current = record.current_episode;
              } else if (record.type === '音') {
                total = record.total_tracks;
                current = record.current_track;
              }
              
              let progress = 0;
              if (total && total > 0 && current !== null) {
                progress = Math.min((current / total) * 100, 100);
              }
              
              return {
                ...record,
                progress,
                total,
                current
              };
            }).sort((a, b) => b.progress - a.progress);
          }
          
          res.json(result);
        });
      });
    });
  });
});

app.post('/api/records', (req, res) => {
  const { 
    type, name, rating, status, feeling,
    total_pages, current_page,
    total_episodes, current_episode,
    total_tracks, current_track
  } = req.body;
  
  if (!type || !name || !rating || !status) {
    res.status(400).json({ error: '类型、名称、评分和状态为必填项' });
    return;
  }
  
  if (rating < 1 || rating > 5) {
    res.status(400).json({ error: '评分必须在 1-5 之间' });
    return;
  }
  
  const query = `
    INSERT INTO records (
      type, name, rating, status, feeling,
      total_pages, current_page,
      total_episodes, current_episode,
      total_tracks, current_track
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [
    type, name, rating, status, feeling,
    total_pages || null, current_page || null,
    total_episodes || null, current_episode || null,
    total_tracks || null, current_track || null
  ], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    res.json({
      id: this.lastID,
      type,
      name,
      rating,
      status,
      feeling,
      total_pages,
      current_page,
      total_episodes,
      current_episode,
      total_tracks,
      current_track
    });
  });
});

app.put('/api/records/:id', (req, res) => {
  const { id } = req.params;
  const { 
    type, name, rating, status, feeling,
    total_pages, current_page,
    total_episodes, current_episode,
    total_tracks, current_track
  } = req.body;
  
  if (!type || !name || !rating || !status) {
    res.status(400).json({ error: '类型、名称、评分和状态为必填项' });
    return;
  }
  
  if (rating < 1 || rating > 5) {
    res.status(400).json({ error: '评分必须在 1-5 之间' });
    return;
  }
  
  const query = `
    UPDATE records SET 
      type = ?, name = ?, rating = ?, status = ?, feeling = ?,
      total_pages = ?, current_page = ?,
      total_episodes = ?, current_episode = ?,
      total_tracks = ?, current_track = ?
    WHERE id = ?
  `;
  
  db.run(query, [
    type, name, rating, status, feeling,
    total_pages || null, current_page || null,
    total_episodes || null, current_episode || null,
    total_tracks || null, current_track || null,
    id
  ], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (this.changes === 0) {
      res.status(404).json({ error: '记录不存在' });
      return;
    }
    
    res.json({
      id: parseInt(id),
      type,
      name,
      rating,
      status,
      feeling,
      total_pages,
      current_page,
      total_episodes,
      current_episode,
      total_tracks,
      current_track
    });
  });
});

app.delete('/api/records/:id', (req, res) => {
  const { id } = req.params;
  
  const query = 'DELETE FROM records WHERE id = ?';
  
  db.run(query, [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (this.changes === 0) {
      res.status(404).json({ error: '记录不存在' });
      return;
    }
    
    res.json({ message: '删除成功' });
  });
});

app.post('/api/init-mock-data', (req, res) => {
  const mockData = [
    {
      type: '书',
      name: 'JavaScript高级程序设计',
      rating: 5,
      status: '进行中',
      feeling: '这本书非常详细，适合前端开发者深入学习。',
      total_pages: 960,
      current_page: 450,
      total_episodes: null,
      current_episode: null,
      total_tracks: null,
      current_track: null,
      created_at: '2026-05-01 10:30:00'
    },
    {
      type: '影',
      name: '权力的游戏 第一季',
      rating: 5,
      status: '已看完',
      feeling: '经典美剧，剧情紧凑，人物塑造出色。',
      total_pages: null,
      current_page: null,
      total_episodes: 10,
      current_episode: 10,
      total_tracks: null,
      current_track: null,
      created_at: '2026-05-02 14:20:00'
    },
    {
      type: '音',
      name: '周杰伦 - 依然范特西',
      rating: 5,
      status: '进行中',
      feeling: '经典专辑，每首歌都很好听。',
      total_pages: null,
      current_page: null,
      total_episodes: null,
      current_episode: null,
      total_tracks: 10,
      current_track: 7,
      created_at: '2026-05-03 09:15:00'
    },
    {
      type: '书',
      name: '活着',
      rating: 4,
      status: '已看完',
      feeling: '余华的作品总是让人深思生命的意义。',
      total_pages: 191,
      current_page: 191,
      total_episodes: null,
      current_episode: null,
      total_tracks: null,
      current_track: null,
      created_at: '2026-04-28 16:45:00'
    },
    {
      type: '影',
      name: '狂飙',
      rating: 5,
      status: '进行中',
      feeling: '国产剧的巅峰之作，张颂文演技炸裂。',
      total_pages: null,
      current_page: null,
      total_episodes: 39,
      current_episode: 25,
      total_tracks: null,
      current_track: null,
      created_at: '2026-04-30 20:10:00'
    },
    {
      type: '音',
      name: '林俊杰 - 伟大的渺小',
      rating: 4,
      status: '已看完',
      feeling: '林俊杰的音乐总是充满力量和感动。',
      total_pages: null,
      current_page: null,
      total_episodes: null,
      current_episode: null,
      total_tracks: 11,
      current_track: 11,
      created_at: '2026-05-01 22:30:00'
    }
  ];
  
  db.serialize(() => {
    db.run(`DROP TABLE IF EXISTS records`);
    
    db.run(`
      CREATE TABLE records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        rating INTEGER NOT NULL,
        status TEXT NOT NULL,
        feeling TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        total_pages INTEGER,
        current_page INTEGER,
        total_episodes INTEGER,
        current_episode INTEGER,
        total_tracks INTEGER,
        current_track INTEGER
      )
    `);
    
    let insertedCount = 0;
    const totalCount = mockData.length;
    
    const insertQuery = `
      INSERT INTO records (
        type, name, rating, status, feeling,
        total_pages, current_page,
        total_episodes, current_episode,
        total_tracks, current_track,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    mockData.forEach((data) => {
      const values = [
        data.type, data.name, data.rating, data.status, data.feeling,
        data.total_pages, data.current_page,
        data.total_episodes, data.current_episode,
        data.total_tracks, data.current_track,
        data.created_at
      ];
      
      db.run(insertQuery, values, function(insertErr) {
        if (insertErr) {
          console.error('插入数据失败:', insertErr);
        }
        insertedCount++;
        
        if (insertedCount === totalCount) {
          res.json({ 
            message: 'Mock数据初始化成功', 
            count: totalCount 
          });
        }
      });
    });
  });
});

const initDatabaseAndStartServer = () => {
  db.all(`PRAGMA table_info(records)`, [], (err, columns) => {
    if (err) {
      console.error('检查表结构失败:', err);
      startServer();
      return;
    }
    
    const columnNames = columns.map(col => col.name);
    const requiredColumns = [
      'id', 'type', 'name', 'rating', 'status', 'feeling', 'created_at',
      'total_pages', 'current_page',
      'total_episodes', 'current_episode',
      'total_tracks', 'current_track'
    ];
    
    const hasAllColumns = requiredColumns.every(col => columnNames.includes(col));
    
    if (!hasAllColumns) {
      console.log('数据库表结构不完整，正在重建...');
      
      db.serialize(() => {
        db.run(`DROP TABLE IF EXISTS records`);
        
        db.run(`
          CREATE TABLE records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL,
            name TEXT NOT NULL,
            rating INTEGER NOT NULL,
            status TEXT NOT NULL,
            feeling TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            total_pages INTEGER,
            current_page INTEGER,
            total_episodes INTEGER,
            current_episode INTEGER,
            total_tracks INTEGER,
            current_track INTEGER
          )
        `, (createErr) => {
          if (createErr) {
            console.error('创建表失败:', createErr);
          } else {
            console.log('数据库表重建成功');
          }
          startServer();
        });
      });
    } else {
      startServer();
    }
  });
};

const startServer = () => {
  app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
  });
};

initDatabaseAndStartServer();
