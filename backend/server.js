const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3001;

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

app.post('/api/records', (req, res) => {
  const { type, name, rating, status, feeling } = req.body;
  
  if (!type || !name || !rating || !status) {
    res.status(400).json({ error: '类型、名称、评分和状态为必填项' });
    return;
  }
  
  if (rating < 1 || rating > 5) {
    res.status(400).json({ error: '评分必须在 1-5 之间' });
    return;
  }
  
  const query = `
    INSERT INTO records (type, name, rating, status, feeling)
    VALUES (?, ?, ?, ?, ?)
  `;
  
  db.run(query, [type, name, rating, status, feeling], function(err) {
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
      feeling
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

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
