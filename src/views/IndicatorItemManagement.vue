<template>
  <div>
    <h1>指标项管理</h1>
    <el-card>
      <template #header>
        <div class="card-header">
          <span>指标项列表 (API: /indicator-item/list)</span>
          <el-button type="primary" @click="fetchItems" :loading="loading">刷新列表</el-button>
        </div>
      </template>
      
      <el-alert title="默认执行时间范围: 2020-01-01 至 2020-12-31" type="info" style="margin-bottom: 15px" :closable="false" />

      <el-table :data="items" border style="margin-top: 20px" v-loading="loading" height="600">
        <el-table-column prop="code" label="代码" width="150" sortable />
        <el-table-column prop="name" label="名称" width="200" show-overflow-tooltip />
        <el-table-column prop="sqlTemplate" label="计算逻辑 (SQL)" show-overflow-tooltip />
        <el-table-column label="操作" width="150">
          <template #default="scope">
            <el-button type="primary" size="small" @click="executeItem(scope.row)" :loading="scope.row.executing">执行计算</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Execution Result Dialog -->
      <el-dialog v-model="resultVisible" title="计算结果" width="500px">
        <div v-if="currentResult">
           <el-descriptions :column="1" border>
             <el-descriptions-item label="指标项">{{ currentResult.name }} ({{ currentResult.code }})</el-descriptions-item>
             <el-descriptions-item label="时间范围">2020-01-01 ~ 2020-12-31</el-descriptions-item>
             <el-descriptions-item label="计算结果">
               <span style="font-size: 18px; font-weight: bold; color: #409EFF">{{ currentResult.value }}</span>
             </el-descriptions-item>
           </el-descriptions>
        </div>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from '../api/request'
import { ElMessage } from 'element-plus'

interface IndicatorItem {
  code: string
  name: string
  sqlTemplate: string
  status: number
  description: string | null
  // UI state
  executing?: boolean
}

const items = ref<IndicatorItem[]>([])
const loading = ref(false)
const resultVisible = ref(false)
const currentResult = ref<any>(null)

const fetchItems = async () => {
  loading.value = true
  try {
    // Use the correct API endpoint provided by backend
    let res: any = await axios.get('/indicator-item/list')
    
    // Auto-init if empty
    if (!res || (res.data && Array.isArray(res.data) && res.data.length === 0) || (Array.isArray(res) && res.length === 0)) {
        console.log('Indicator Items empty, initializing...')
        ElMessage.info('正在初始化数据...')
        try {
            await axios.get('/setup/init-tables')
            await axios.get('/setup/init-more-indicators')
            await axios.get('/setup/init-derived-indicators')
            res = await axios.get('/indicator-item/list')
            ElMessage.success('数据初始化成功')
        } catch (err) {
            console.error('Auto-init failed', err)
        }
    }

    // The response is expected to be { code: 200, data: [...] }
    // Since interceptor returns response.data, res is that object.
    if (res && res.data && Array.isArray(res.data)) {
      items.value = res.data
    } else if (Array.isArray(res)) {
       // Just in case interceptor behavior changes or backend returns array directly
       items.value = res
    }
  } catch (e) {
    ElMessage.error('获取指标项列表失败')
    console.error(e)
  } finally {
    loading.value = false
  }
}

const executeItem = async (item: IndicatorItem) => {
  item.executing = true
  try {
    // Execute with fixed 2020 range as requested
    // Pass empty object {} to ensure Content-Type: application/json is sent
    const res: any = await axios.post(`/indicator-item/${item.code}/execute`, {}, {
      params: { 
        startDate: '2020-01-01', 
        endDate: '2020-12-31' 
      }
    })
    
    // The response might be a map or object. Let's assume standard result structure or check swagger.
    // Swagger says returns ResultMapStringObject.
    // Let's inspect what we get. Usually it contains the value.
    let val = 'N/A'
    if (res && res.data) {
        // If data is a map/object, try to find a value field or just show the whole thing
        if (typeof res.data === 'object') {
            val = JSON.stringify(res.data)
            // If it has a specific key like 'value' or the code itself
            if (res.data.value !== undefined) val = res.data.value
            else if (res.data[item.code] !== undefined) val = res.data[item.code]
        } else {
            val = res.data
        }
    }

    currentResult.value = {
      code: item.code,
      name: item.name,
      value: val
    }
    resultVisible.value = true
    ElMessage.success('计算成功')
  } catch (e) {
    ElMessage.error('执行失败')
    console.error(e)
  } finally {
    item.executing = false
  }
}

onMounted(() => {
  fetchItems()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
