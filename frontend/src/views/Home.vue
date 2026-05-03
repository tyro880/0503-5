<template>
  <div class="app">
    <transition name="fade">
      <div v-if="showToast" class="toast" :class="toastType">
        {{ toastMessage }}
      </div>
    </transition>
    
    <header class="header">
      <h1>📚 书影音记录本</h1>
      <div class="header-actions">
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
        <router-link to="/statistics" class="statistics-btn">
          📊 统计看板
        </router-link>
      </div>
    </header>

    <main class="main">
      <div class="add-section">
        <h2>{{ isEdit ? '编辑记录' : '添加新记录' }}</h2>
        <div class="add-form">
          <div class="form-row">
            <div class="form-group">
              <label>类型</label>
              <select v-model="formRecord.type" :disabled="isEdit">
                <option value="">请选择</option>
                <option value="书">📖 书</option>
                <option value="影">🎬 影</option>
                <option value="音">🎵 音</option>
              </select>
            </div>
            
            <div class="form-group">
              <label>名称</label>
              <input type="text" v-model="formRecord.name" placeholder="输入名称" />
            </div>
            
            <div class="form-group">
              <label>评分</label>
              <div class="star-rating">
                <span 
                  v-for="star in 5" 
                  :key="star"
                  @click="setRating(star)"
                  class="star"
                  :class="{ active: star <= formRecord.rating }"
                >★</span>
              </div>
            </div>
            
            <div class="form-group">
              <label>状态</label>
              <select v-model="formRecord.status">
                <option value="">请选择</option>
                <option value="想看">想看</option>
                <option value="进行中">进行中</option>
                <option value="已看完">已看完</option>
              </select>
            </div>
          </div>

          <div v-if="formRecord.type === '书'" class="form-row progress-row">
            <div class="form-group">
              <label>总页数</label>
              <input 
                type="number" 
                v-model.number="formRecord.total_pages" 
                placeholder="输入总页数" 
                min="1" 
              />
            </div>
            <div class="form-group">
              <label>当前页</label>
              <input 
                type="number" 
                v-model.number="formRecord.current_page" 
                placeholder="输入当前页" 
                min="0" 
              />
            </div>
          </div>

          <div v-else-if="formRecord.type === '影'" class="form-row progress-row">
            <div class="form-group">
              <label>总集数</label>
              <input 
                type="number" 
                v-model.number="formRecord.total_episodes" 
                placeholder="输入总集数" 
                min="1" 
              />
            </div>
            <div class="form-group">
              <label>当前集</label>
              <input 
                type="number" 
                v-model.number="formRecord.current_episode" 
                placeholder="输入当前集" 
                min="0" 
              />
            </div>
          </div>

          <div v-else-if="formRecord.type === '音'" class="form-row progress-row">
            <div class="form-group">
              <label>总曲目</label>
              <input 
                type="number" 
                v-model.number="formRecord.total_tracks" 
                placeholder="输入总曲目" 
                min="1" 
              />
            </div>
            <div class="form-group">
              <label>当前听到第几首</label>
              <input 
                type="number" 
                v-model.number="formRecord.current_track" 
                placeholder="输入当前曲目" 
                min="0" 
              />
            </div>
          </div>
          
          <div class="form-group">
            <label>简短感受</label>
            <textarea v-model="formRecord.feeling" placeholder="输入你的感受（可选）" rows="3"></textarea>
          </div>
          
          <div class="form-actions">
            <button type="button" class="add-btn" @click="handleSubmit">
              {{ isEdit ? '更新记录' : '添加记录' }}
            </button>
            <button v-if="isEdit" type="button" class="cancel-btn" @click="cancelEdit">
              取消编辑
            </button>
          </div>
        </div>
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
              <div class="card-actions">
                <button 
                  @click="editRecord(record)" 
                  class="edit-btn"
                  title="编辑记录"
                >✏️</button>
                <button 
                  @click="deleteRecord(record.id)" 
                  class="delete-btn"
                  title="删除记录"
                >×</button>
              </div>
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

              <div 
                v-if="hasProgress(record)" 
                class="progress-section"
                :title="getProgressText(record)"
              >
                <div class="progress-label">
                  <span>{{ getProgressLabel(record.type) }}</span>
                  <span class="progress-percent">{{ getProgressPercent(record) }}%</span>
                </div>
                <div class="progress-bar">
                  <div 
                    class="progress-fill"
                    :class="'progress-' + getTypeClass(record.type)"
                    :style="{ width: getProgressPercent(record) + '%' }"
                  ></div>
                </div>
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
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();
const API_BASE = 'http://localhost:9000/api';

const records = ref([]);
const stats = ref({ total: 0, completed: 0 });
const filterType = ref('');
const sortOrder = ref('');
const showFullFeeling = ref({});
const isEdit = ref(false);
const editingId = ref(null);

const showToast = ref(false);
const toastMessage = ref('');
const toastType = ref('success');
let toastTimer = null;

const showToastMessage = (message, type = 'success') => {
  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastMessage.value = message;
  toastType.value = type;
  showToast.value = true;
  toastTimer = setTimeout(() => {
    showToast.value = false;
  }, 2000);
};

const defaultFormRecord = {
  type: '',
  name: '',
  rating: 0,
  status: '',
  feeling: '',
  total_pages: null,
  current_page: null,
  total_episodes: null,
  current_episode: null,
  total_tracks: null,
  current_track: null
};

const formRecord = ref({ ...defaultFormRecord });

const initMockData = async () => {
  try {
    await axios.post(`${API_BASE}/init-mock-data`);
    console.log('Mock数据初始化成功');
  } catch (error) {
    console.error('初始化Mock数据失败:', error);
  }
};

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
  formRecord.value.rating = star;
};

const resetForm = () => {
  formRecord.value = { ...defaultFormRecord };
  isEdit.value = false;
  editingId.value = null;
};

const handleSubmit = () => {
  console.log('handleSubmit 被调用, isEdit:', isEdit.value);
  if (isEdit.value) {
    updateRecord();
  } else {
    addRecord();
  }
};

const addRecord = async () => {
  console.log('addRecord 函数被调用, formRecord:', formRecord.value);
  if (!formRecord.value.type) {
    showToastMessage('请选择类型', 'error');
    return;
  }
  if (!formRecord.value.name) {
    showToastMessage('请输入名称', 'error');
    return;
  }
  if (!formRecord.value.rating) {
    showToastMessage('请选择评分', 'error');
    return;
  }
  if (!formRecord.value.status) {
    showToastMessage('请选择状态', 'error');
    return;
  }
  
  console.log('发送添加请求:', formRecord.value);
  
  try {
    const response = await axios.post(`${API_BASE}/records`, formRecord.value);
    console.log('添加成功:', response.data);
    resetForm();
    await fetchRecords();
    await fetchStats();
    showToastMessage('已添加');
  } catch (error) {
    console.error('添加记录失败:', error);
    showToastMessage('添加失败，请重试', 'error');
  }
};

const editRecord = (record) => {
  isEdit.value = true;
  editingId.value = record.id;
  formRecord.value = {
    type: record.type || '',
    name: record.name || '',
    rating: record.rating || 0,
    status: record.status || '',
    feeling: record.feeling || '',
    total_pages: record.total_pages || null,
    current_page: record.current_page || null,
    total_episodes: record.total_episodes || null,
    current_episode: record.current_episode || null,
    total_tracks: record.total_tracks || null,
    current_track: record.current_track || null
  };
};

const cancelEdit = () => {
  resetForm();
};

const updateRecord = async () => {
  if (!formRecord.value.type) {
    showToastMessage('请选择类型', 'error');
    return;
  }
  if (!formRecord.value.name) {
    showToastMessage('请输入名称', 'error');
    return;
  }
  if (!formRecord.value.rating) {
    showToastMessage('请选择评分', 'error');
    return;
  }
  if (!formRecord.value.status) {
    showToastMessage('请选择状态', 'error');
    return;
  }
  
  try {
    await axios.put(`${API_BASE}/records/${editingId.value}`, formRecord.value);
    resetForm();
    await fetchRecords();
    await fetchStats();
    showToastMessage('已更新');
  } catch (error) {
    console.error('更新记录失败:', error);
    showToastMessage('更新失败，请重试', 'error');
  }
};

const deleteRecord = async (id) => {
  if (!confirm('确定要删除这条记录吗？')) return;
  
  try {
    await axios.delete(`${API_BASE}/records/${id}`);
    if (isEdit.value && editingId.value === id) {
      resetForm();
    }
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

const hasProgress = (record) => {
  if (record.type === '书') {
    return record.total_pages && record.total_pages > 0;
  } else if (record.type === '影') {
    return record.total_episodes && record.total_episodes > 0;
  } else if (record.type === '音') {
    return record.total_tracks && record.total_tracks > 0;
  }
  return false;
};

const getProgressLabel = (type) => {
  const map = { '书': '页数', '影': '集数', '音': '曲目' };
  return map[type] || '进度';
};

const getProgressPercent = (record) => {
  let total = null;
  let current = null;
  
  if (record.type === '书') {
    total = record.total_pages;
    current = record.current_page || 0;
  } else if (record.type === '影') {
    total = record.total_episodes;
    current = record.current_episode || 0;
  } else if (record.type === '音') {
    total = record.total_tracks;
    current = record.current_track || 0;
  }
  
  if (!total || total <= 0) return 0;
  const percent = (current / total) * 100;
  return Math.min(Math.round(percent * 10) / 10, 100);
};

const getProgressText = (record) => {
  let total = null;
  let current = null;
  let unit = '';
  
  if (record.type === '书') {
    total = record.total_pages;
    current = record.current_page || 0;
    unit = '页';
  } else if (record.type === '影') {
    total = record.total_episodes;
    current = record.current_episode || 0;
    unit = '集';
  } else if (record.type === '音') {
    total = record.total_tracks;
    current = record.current_track || 0;
    unit = '首';
  }
  
  return `进度: ${current}/${total}${unit} (${getProgressPercent(record)}%)`;
};

onMounted(async () => {
  await fetchRecords();
  if (records.value.length === 0) {
    await initMockData();
  }
  fetchRecords();
  fetchStats();
});
</script>

<style>
.app {
  min-height: 100vh;
  position: relative;
}

.toast {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  z-index: 9999;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.toast.success {
  background: #4caf50;
  color: white;
}

.toast.error {
  background: #f44336;
  color: white;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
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

.header-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 2rem;
  flex-wrap: wrap;
}

.stats {
  display: flex;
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

.statistics-btn {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 500;
  transition: background 0.2s, transform 0.2s;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.statistics-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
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

.progress-row {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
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

.form-group input:disabled {
  background: #f5f5f5;
  cursor: not-allowed;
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

.form-actions {
  display: flex;
  gap: 1rem;
  align-items: center;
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
}

.add-btn:hover {
  opacity: 0.9;
}

.cancel-btn {
  padding: 0.75rem 2rem;
  background: #f5f5f5;
  color: #666;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.cancel-btn:hover {
  background: #e9e9e9;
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
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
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

.card-actions {
  display: flex;
  gap: 0.5rem;
}

.edit-btn {
  background: none;
  border: none;
  font-size: 1rem;
  color: #999;
  cursor: pointer;
  transition: color 0.2s;
  padding: 0.25rem;
}

.edit-btn:hover {
  color: #667eea;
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

.progress-section {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid #eee;
  cursor: pointer;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 0.85rem;
  color: #666;
}

.progress-percent {
  font-weight: 600;
  color: #333;
}

.progress-bar {
  height: 8px;
  background: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-fill.progress-book {
  background: linear-gradient(90deg, #2196f3, #1976d2);
}

.progress-fill.progress-movie {
  background: linear-gradient(90deg, #f44336, #d32f2f);
}

.progress-fill.progress-music {
  background: linear-gradient(90deg, #9c27b0, #7b1fa2);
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
