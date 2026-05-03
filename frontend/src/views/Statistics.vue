<template>
  <div class="statistics-page">
    <header class="header">
      <div class="header-content">
        <router-link to="/" class="back-btn">← 返回首页</router-link>
        <h1>📊 统计看板</h1>
        <div class="header-placeholder"></div>
      </div>
    </header>

    <main class="main">
      <div v-if="statsData.inProgress && statsData.inProgress.length > 0" class="in-progress-section">
        <h2>📌 进行中 (按进度排序)</h2>
        <div class="in-progress-grid">
          <div 
            v-for="item in statsData.inProgress" 
            :key="item.id" 
            class="in-progress-card"
            :class="'type-' + getTypeClass(item.type)"
          >
            <div class="card-header">
              <span class="type-icon">{{ getTypeIcon(item.type) }}</span>
              <span class="item-name">{{ item.name }}</span>
              <span class="progress-badge">{{ item.progress.toFixed(1) }}%</span>
            </div>
            <div class="progress-bar-container">
              <div 
                class="progress-fill"
                :class="'progress-' + getTypeClass(item.type)"
                :style="{ width: item.progress + '%' }"
              ></div>
            </div>
            <div class="progress-info">
              <span class="progress-text">{{ getProgressText(item) }}</span>
              <span class="rating-stars">
                <span 
                  v-for="star in 5" 
                  :key="star"
                  class="star"
                  :class="{ active: star <= item.rating }"
                >★</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="charts-section">
        <h2>📈 数据统计</h2>
        
        <div class="charts-grid">
          <div class="chart-card">
            <h3>本月每日完成量</h3>
            <canvas ref="lineChartRef" class="chart-canvas"></canvas>
          </div>

          <div class="chart-card">
            <h3>类型分布</h3>
            <canvas ref="pieChartRef" class="chart-canvas"></canvas>
          </div>

          <div class="chart-card">
            <h3>评分分布</h3>
            <canvas ref="barChartRef" class="chart-canvas"></canvas>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

const router = useRouter();
const API_BASE = 'http://localhost:9000/api';

const statsData = ref({
  dailyCompletions: [],
  typeDistribution: [],
  ratingDistribution: [],
  inProgress: [],
  daysInMonth: 30
});

const lineChartRef = ref(null);
const pieChartRef = ref(null);
const barChartRef = ref(null);

let resizeObserver = null;

const fetchStats = async () => {
  try {
    const response = await axios.get(`${API_BASE}/stats/detailed`);
    statsData.value = response.data;
    await nextTick();
    drawAllCharts();
  } catch (error) {
    console.error('获取统计数据失败:', error);
  }
};

const getTypeClass = (type) => {
  const map = { '书': 'book', '影': 'movie', '音': 'music' };
  return map[type] || 'book';
};

const getTypeIcon = (type) => {
  const map = { '书': '📖', '影': '🎬', '音': '🎵' };
  return map[type] || '📖';
};

const getProgressText = (item) => {
  let unit = '';
  if (item.type === '书') unit = '页';
  else if (item.type === '影') unit = '集';
  else if (item.type === '音') unit = '首';
  
  return `${item.current || 0}/${item.total || 0}${unit}`;
};

const drawAllCharts = () => {
  drawLineChart();
  drawPieChart();
  drawBarChart();
};

const drawLineChart = () => {
  const canvas = lineChartRef.value;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  
  const width = rect.width;
  const height = rect.height;
  const padding = { top: 40, right: 30, bottom: 50, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  
  ctx.clearRect(0, 0, width, height);
  
  const data = statsData.value.dailyCompletions;
  if (data.length === 0) {
    ctx.fillStyle = '#999';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('暂无数据', width / 2, height / 2);
    return;
  }
  
  const maxValue = Math.max(...data.map(d => d.count), 1);
  
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.stroke();
  
  const yStep = chartHeight / 5;
  const valueStep = Math.ceil(maxValue / 5);
  ctx.fillStyle = '#666';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  
  for (let i = 0; i <= 5; i++) {
    const y = padding.top + chartHeight - i * yStep;
    const value = i * valueStep;
    
    ctx.fillText(value.toString(), padding.left - 10, y + 4);
    
    ctx.strokeStyle = '#f0f0f0';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  const xStep = chartWidth / Math.max(data.length - 1, 1);
  ctx.textAlign = 'center';
  
  data.forEach((d, i) => {
    const x = padding.left + i * xStep;
    const showLabel = i % Math.ceil(data.length / 10) === 0 || i === data.length - 1;
    
    if (showLabel) {
      ctx.fillStyle = '#666';
      ctx.fillText(`${d.day}`, x, height - padding.bottom + 20);
    }
  });
  
  ctx.fillStyle = '#333';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('日期', width / 2, height - 10);
  
  ctx.save();
  ctx.translate(15, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('数量', 0, 0);
  ctx.restore();
  
  ctx.beginPath();
  ctx.strokeStyle = '#667eea';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  
  data.forEach((d, i) => {
    const x = padding.left + i * xStep;
    const y = padding.top + chartHeight - (d.count / maxValue) * chartHeight;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
  
  ctx.beginPath();
  data.forEach((d, i) => {
    const x = padding.left + i * xStep;
    const y = padding.top + chartHeight - (d.count / maxValue) * chartHeight;
    
    if (i === 0) {
      ctx.moveTo(x, padding.top + chartHeight);
      ctx.lineTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    
    if (i === data.length - 1) {
      ctx.lineTo(x, padding.top + chartHeight);
      ctx.closePath();
    }
  });
  
  const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
  gradient.addColorStop(0, 'rgba(102, 126, 234, 0.3)');
  gradient.addColorStop(1, 'rgba(102, 126, 234, 0.05)');
  ctx.fillStyle = gradient;
  ctx.fill();
  
  data.forEach((d, i) => {
    const x = padding.left + i * xStep;
    const y = padding.top + chartHeight - (d.count / maxValue) * chartHeight;
    
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = d.count > 0 ? '#667eea' : '#ccc';
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
};

const drawPieChart = () => {
  const canvas = pieChartRef.value;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  
  const width = rect.width;
  const height = rect.height;
  
  ctx.clearRect(0, 0, width, height);
  
  const data = statsData.value.typeDistribution;
  const total = data.reduce((sum, d) => sum + d.count, 0);
  
  if (total === 0) {
    ctx.fillStyle = '#999';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('暂无数据', width / 2, height / 2);
    return;
  }
  
  const centerX = width / 2;
  const centerY = height / 2 - 10;
  const radius = Math.min(width, height) / 3;
  
  const colors = {
    '书': '#4caf50',
    '影': '#f44336',
    '音': '#2196f3'
  };
  
  let startAngle = -Math.PI / 2;
  
  data.forEach((d) => {
    const sliceAngle = (d.count / total) * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;
    
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.closePath();
    
    ctx.fillStyle = colors[d.type] || '#999';
    ctx.fill();
    
    const midAngle = startAngle + sliceAngle / 2;
    const labelRadius = radius * 0.65;
    const labelX = centerX + Math.cos(midAngle) * labelRadius;
    const labelY = centerY + Math.sin(midAngle) * labelRadius;
    
    if (sliceAngle > 0.2) {
      ctx.fillStyle = 'white';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      const percentage = ((d.count / total) * 100).toFixed(1);
      ctx.fillText(`${percentage}%`, labelX, labelY);
    }
    
    startAngle = endAngle;
  });
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'white';
  ctx.fill();
  
  ctx.fillStyle = '#333';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('总计', centerX, centerY - 10);
  ctx.fillStyle = '#667eea';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(total.toString(), centerX, centerY + 15);
  
  const legendY = height - 40;
  const legendStartX = (width - data.length * 100) / 2;
  
  data.forEach((d, i) => {
    const x = legendStartX + i * 100;
    
    ctx.fillStyle = colors[d.type] || '#999';
    ctx.fillRect(x, legendY, 12, 12);
    
    ctx.fillStyle = '#333';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${getTypeIcon(d.type)}${d.type} (${d.count})`, x + 18, legendY + 10);
  });
};

const drawBarChart = () => {
  const canvas = barChartRef.value;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  
  const width = rect.width;
  const height = rect.height;
  const padding = { top: 40, right: 30, bottom: 60, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  
  ctx.clearRect(0, 0, width, height);
  
  const data = statsData.value.ratingDistribution;
  const maxValue = Math.max(...data.map(d => d.count), 1);
  
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, height - padding.bottom);
  ctx.stroke();
  
  const yStep = chartHeight / 5;
  const valueStep = Math.ceil(maxValue / 5);
  ctx.fillStyle = '#666';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  
  for (let i = 0; i <= 5; i++) {
    const y = padding.top + chartHeight - i * yStep;
    const value = i * valueStep;
    
    ctx.fillText(value.toString(), padding.left - 10, y + 4);
    
    ctx.strokeStyle = '#f0f0f0';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  const barWidth = chartWidth / data.length * 0.6;
  const barGap = chartWidth / data.length * 0.4;
  
  const colors = ['#f44336', '#ff9800', '#ffc107', '#8bc34a', '#4caf50'];
  
  data.forEach((d, i) => {
    const x = padding.left + i * (chartWidth / data.length) + barGap / 2;
    const barHeight = (d.count / maxValue) * chartHeight;
    const y = padding.top + chartHeight - barHeight;
    
    const gradient = ctx.createLinearGradient(x, y, x, padding.top + chartHeight);
    gradient.addColorStop(0, colors[i]);
    gradient.addColorStop(1, colors[i] + '99');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, [4, 4, 0, 0]);
    ctx.fill();
    
    if (d.count > 0) {
      ctx.fillStyle = '#333';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.count.toString(), x + barWidth / 2, y - 8);
    }
    
    ctx.fillStyle = '#333';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${d.rating}星`, x + barWidth / 2, height - padding.bottom + 20);
    
    ctx.font = '16px sans-serif';
    ctx.fillText('★'.repeat(d.rating), x + barWidth / 2, height - padding.bottom + 38);
  });
  
  ctx.fillStyle = '#333';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('评分', width / 2, height - 10);
  
  ctx.save();
  ctx.translate(15, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('数量', 0, 0);
  ctx.restore();
};

const handleResize = () => {
  drawAllCharts();
};

onMounted(async () => {
  await fetchStats();
  
  resizeObserver = new ResizeObserver(handleResize);
  if (lineChartRef.value) resizeObserver.observe(lineChartRef.value);
  if (pieChartRef.value) resizeObserver.observe(pieChartRef.value);
  if (barChartRef.value) resizeObserver.observe(barChartRef.value);
});

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
});
</script>

<style>
.statistics-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 1.5rem;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.back-btn {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
  transition: background 0.2s;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.header h1 {
  font-size: 1.5rem;
  margin: 0;
}

.header-placeholder {
  width: 80px;
}

.main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.in-progress-section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.in-progress-section h2 {
  margin-bottom: 1rem;
  color: #333;
  font-size: 1.25rem;
}

.in-progress-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}

.in-progress-card {
  background: #fafafa;
  border-radius: 8px;
  padding: 1rem;
  border-left: 4px solid #ccc;
  transition: transform 0.2s, box-shadow 0.2s;
}

.in-progress-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.in-progress-card.type-book {
  border-left-color: #4caf50;
}

.in-progress-card.type-movie {
  border-left-color: #f44336;
}

.in-progress-card.type-music {
  border-left-color: #2196f3;
}

.in-progress-card .card-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.type-icon {
  font-size: 1.25rem;
}

.item-name {
  flex: 1;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-badge {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
}

.progress-bar-container {
  height: 6px;
  background: #e0e0e0;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.progress-fill {
  height: 100%;
  border-radius: 3px;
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

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85rem;
}

.progress-text {
  color: #666;
}

.rating-stars {
  display: flex;
  gap: 0.1rem;
}

.rating-stars .star {
  font-size: 0.9rem;
  color: #ddd;
}

.rating-stars .star.active {
  color: #ffc107;
}

.charts-section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.charts-section h2 {
  margin-bottom: 1.5rem;
  color: #333;
  font-size: 1.25rem;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
}

.chart-card {
  background: #fafafa;
  border-radius: 8px;
  padding: 1rem;
}

.chart-card h3 {
  margin-bottom: 1rem;
  color: #555;
  font-size: 1rem;
  text-align: center;
}

.chart-canvas {
  width: 100%;
  height: 300px;
  display: block;
}
</style>
