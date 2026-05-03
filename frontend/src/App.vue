<template>
  <div class="app">
    <header class="header">
      <h1>📚 书影音记录本</h1>
      <div class="stats">
        <div class="stat-item">
          <span class="stat-number">{{ stats.total }}</span>
          <span class="stat-label">总记录</span>
        </div>
        <div class="stat-item">
          <span class="stat-number">{{ stats.completed }}</span>
          <span class="stat-label">已看完</span>
        </div>
      </div>
    </header>

    <main class="main">
      <div class="add-section">
        <h2>添加新记录</h2>
        <form @submit.prevent="addRecord" class="add-form">
          <div class="form-row">
            <div class="form-group">
              <label>类型</label>
              <select v-model="newRecord.type" required>
                <option value="">请选择</option>
                <option value="书">📖 书</option>
                <option value="影">🎬 影</option>
                <option value="音">🎵 音</option>
              </select>
            </div>
            
            <div class="form-group">
              <label>名称</label>
              <input type="text" v-model="newRecord.name" placeholder="输入名称" required />
            </div>
            
            <div class="form-group">
              <label>评分</label>
              <div class="star-rating">
                <span 
                  v-for="star in 5" 
                  :key="star"
                  @click="setRating(star)"
                  class="star"
                  :class="{ active: star <= newRecord.rating }"
                >★</span>
              </div>
            </div>
            
            <div class="form-group">
              <label>状态</label>
              <select v-model="newRecord.status" required>
                <option value="">请选择</option>
                <option value="想看">想看</option>
                <option value="进行中">进行中</option>
                <option value="已看完">已看完</option>
              </select>
            </div>
          </div>
          
          <div class="form-group">
            <label>简短感受</label>
            <textarea v-model="newRecord.feeling" placeholder="输入你的感受（可选）" rows="3"></textarea>
          </div>
          
          <button type="submit" class="add-btn">添加记录</button>
        </form>
      </div>

      <div class="filter-section">
        <div class="filter-controls">
          <div class="filter-group">
            <label>按类型筛选：</label>
            <select v-model="filterType" @change="fetchRecords">
              <option value="">全部</option>
              <option value="书">📖 书</option>
              <option value="影">🎬 影</option>
              <option value="音">🎵 音</option>
            </select>
          </div>
          
          <div class="filter-group">
            <label>按评分排序：</label>
            <select v-model="sortOrder" @change="fetchRecords">
              <option value="">默认（时间）</option>
              <option value="desc">从高到低</option>
              <option value="asc">从低到高</option>
            </select>
          </div>
        </div>
      </div>

      <div class="records-section">
        <h2>我的记录 ({{ records.length }})</h2>
        <div v-if="records.length === 0" class="empty-state">
          <p>暂无记录，快来添加第一条吧！</p>
        </div>
        <div v-else class="records-grid">
          <div 
            v-for="record in records" 
            :key="record.id" 
            class="record-card"
            :class="'type-' + getTypeClass(record.type)"
          >
            <div class="card-header">
              <span class="type-tag">
                {{ getTypeIcon(record.type) }} {{ record.type }}
              </span>
              <button 
                @click="deleteRecord(record.id)" 
                class="delete-btn"
                title="删除记录"
              >×</button>
            </div>
            
            <div class="card-body">
              <h3 class="record-name">{{ record.name }}</h3>
              
              <div class="record-meta">
                <div class="star-rating">
                  <span 
                    v-for="star in 5" 
                    :key="star"
                    class="star"
                    :class="{ active: star <= record.rating }"
                  >★</span>
                </div>
                <span class="status-badge" :class="'status-' + getStatusClass(record.status)">
                  {{ record.status }}
                </span>
              </div>
              
              <div v-if="record.feeling" class="feeling-section">
                <div 
                  v-if="!showFullFeeling[record.id] && record.feeling.length > 50"
                  class="feeling-text collapsed"
                >
                  {{ record.feeling.slice(0, 50) }}...
                  <button @click="toggleFeeling(record.id)" class="toggle-btn">展开</button>
                </div>
                <div v-else class="feeling-text">
                  {{ record.feeling }}
                  <button 
                    v-if="record.feeling.length > 50" 
                    @click="toggleFeeling(record.id)" 
                    class="toggle-btn"
                  >收起</button>
                </div>
              </div>
            </div>
            
            <div class="card-footer">
              <span class="create-time">{{ formatDate(record.created_at) }}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

const records = ref([]);
const stats = ref({ total: 0, completed: 0 });
const filterType = ref('');
const sortOrder = ref('');
const showFullFeeling = ref({});

const newRecord = ref({
  type: '',
  name: '',
  rating: 0,
  status: '',
  feeling: ''
});

const fetchRecords = async () => {
  try {
    const params = {};
    if (filterType.value) params.type = filterType.value;
    if (sortOrder.value) params.sort = sortOrder.value;
    
    const response = await axios.get(`${API_BASE}/records`, { params });
    records.value = response.data;
  } catch (error) {
    console.error('获取记录失败:', error);
  }
};

const fetchStats = async () => {
  try {
    const response = await axios.get(`${API_BASE}/stats`);
    stats.value = response.data;
  } catch (error) {
    console.error('获取统计失败:', error);
  }
};

const setRating = (star) => {
  newRecord.value.rating = star;
};

const addRecord = async () => {
  if (!newRecord.value.rating) {
    alert('请选择评分');
    return;
  }
  
  try {
    await axios.post(`${API_BASE}/records`, newRecord.value);
    
    newRecord.value = {
      type: '',
      name: '',
      rating: 0,
      status: '',
      feeling: ''
    };
    
    fetchRecords();
    fetchStats();
  } catch (error) {
    console.error('添加记录失败:', error);
    alert('添加失败，请重试');
  }
};

const deleteRecord = async (id) => {
  if (!confirm('确定要删除这条记录吗？')) return;
  
  try {
    await axios.delete(`${API_BASE}/records/${id}`);
    fetchRecords();
    fetchStats();
  } catch (error) {
    console.error('删除记录失败:', error);
    alert('删除失败，请重试');
  }
};

const toggleFeeling = (id) => {
  showFullFeeling.value[id] = !showFullFeeling.value[id];
};

const getTypeClass = (type) => {
  const map = { '书': 'book', '影': 'movie', '音': 'music' };
  return map[type] || 'book';
};

const getTypeIcon = (type) => {
  const map = { '书': '📖', '影': '🎬', '音': '🎵' };
  return map[type] || '📖';
};

const getStatusClass = (status) => {
  const map = { '想看': 'wish', '进行中': 'doing', '已看完': 'done' };
  return map[status] || 'wish';
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

onMounted(() => {
  fetchRecords();
  fetchStats();
});
</script>

<style>
.app {
  min-height: 100vh;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem;
  text-align: center;
}

.header h1 {
  font-size: 2rem;
  margin-bottom: 1.5rem;
}

.stats {
  display: flex;
  justify-content: center;
  gap: 3rem;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: bold;
}

.stat-label {
  font-size: 0.9rem;
  opacity: 0.9;
}

.main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.add-section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.add-section h2 {
  margin-bottom: 1rem;
  color: #333;
}

.add-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  font-weight: 500;
  color: #555;
}

.form-group input,
.form-group select,
.form-group textarea {
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 1rem;
  transition: border-color 0.2s;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #667eea;
}

.star-rating {
  display: flex;
  gap: 0.25rem;
}

.star {
  font-size: 1.5rem;
  cursor: pointer;
  color: #ddd;
  transition: color 0.2s;
}

.star.active {
  color: #ffc107;
}

.add-btn {
  padding: 0.75rem 2rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.2s;
  align-self: flex-start;
}

.add-btn:hover {
  opacity: 0.9;
}

.filter-section {
  background: white;
  border-radius: 12px;
  padding: 1rem 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.filter-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filter-group label {
  color: #555;
}

.filter-group select {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 6px;
  cursor: pointer;
}

.records-section h2 {
  margin-bottom: 1.5rem;
  color: #333;
}

.empty-state {
  text-align: center;
  padding: 3rem;
  background: white;
  border-radius: 12px;
  color: #888;
}

.records-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.record-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s, box-shadow 0.2s;
}

.record-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.record-card.type-book {
  border-top: 4px solid #4caf50;
}

.record-card.type-movie {
  border-top: 4px solid #f44336;
}

.record-card.type-music {
  border-top: 4px solid #2196f3;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: #fafafa;
  border-bottom: 1px solid #eee;
}

.type-tag {
  font-weight: 500;
  color: #666;
}

.delete-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  color: #999;
  cursor: pointer;
  transition: color 0.2s;
}

.delete-btn:hover {
  color: #f44336;
}

.card-body {
  padding: 1rem;
}

.record-name {
  font-size: 1.25rem;
  color: #333;
  margin-bottom: 0.75rem;
}

.record-meta {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.record-meta .star-rating .star {
  font-size: 1.25rem;
  cursor: default;
}

.status-badge {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 500;
}

.status-badge.status-wish {
  background: #e3f2fd;
  color: #1976d2;
}

.status-badge.status-doing {
  background: #fff3e0;
  color: #f57c00;
}

.status-badge.status-done {
  background: #e8f5e9;
  color: #388e3c;
}

.feeling-section {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #eee;
}

.feeling-text {
  color: #666;
  line-height: 1.5;
}

.feeling-text.collapsed {
  display: inline;
}

.toggle-btn {
  background: none;
  border: none;
  color: #667eea;
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0;
  margin-left: 0.25rem;
}

.toggle-btn:hover {
  text-decoration: underline;
}

.card-footer {
  padding: 0.75rem 1rem;
  background: #fafafa;
  border-top: 1px solid #eee;
}

.create-time {
  color: #999;
  font-size: 0.85rem;
}
</style>
