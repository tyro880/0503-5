const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'records.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS records (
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

  db.all(`PRAGMA table_info(records)`, [], (err, columns) => {
    if (err) {
      console.error('检查表结构失败:', err);
      return;
    }
    
    const columnNames = columns.map(col => col.name);
    
    const requiredColumns = [
      'total_pages',
      'current_page',
      'total_episodes',
      'current_episode',
      'total_tracks',
      'current_track'
    ];
    
    const missingColumns = requiredColumns.filter(col => !columnNames.includes(col));
    
    if (missingColumns.length > 0) {
      console.log('发现缺失的列，正在迁移数据...');
      
      db.run(`
        CREATE TABLE IF NOT EXISTS records_new (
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
          console.error('创建新表失败:', createErr);
          return;
        }
        
        const existingCols = columnNames.filter(c => 
          ['id', 'type', 'name', 'rating', 'status', 'feeling', 'created_at'].includes(c)
        ).join(', ');
        
        db.run(`
          INSERT INTO records_new (${existingCols})
          SELECT ${existingCols} FROM records
        `, (insertErr) => {
          if (insertErr) {
            console.error('迁移数据失败:', insertErr);
            return;
          }
          
          db.run(`DROP TABLE records`, (dropErr) => {
            if (dropErr) {
              console.error('删除旧表失败:', dropErr);
              return;
            }
            
            db.run(`ALTER TABLE records_new RENAME TO records`, (renameErr) => {
              if (renameErr) {
                console.error('重命名表失败:', renameErr);
              } else {
                console.log('数据库迁移完成');
              }
            });
          });
        });
      });
    }
  });
});

module.exports = db;
