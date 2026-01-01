<template>
  <div class="dashboard">
    <el-card class="filter-card">
      <el-form :inline="true">
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            :clearable="false"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="calculateAll" :loading="loading">计算所有指标</el-button>
        </el-form-item>
      </el-form>
      <el-alert title="注意: 默认时间范围为 2020年，以匹配后台测试数据。" type="warning" :closable="false" />
    </el-card>

    <div class="results-container" v-loading="loading">
      <el-empty v-if="results.length === 0 && !loading" description="请点击计算按钮获取指标数据" />
      
      <el-row :gutter="20" v-else>
        <el-col :span="8" v-for="item in results" :key="item.code" style="margin-bottom: 20px">
          <el-card shadow="hover">
            <template #header>
              <div class="card-header">
                <span :title="item.code" class="card-title">{{ item.name }} ({{ item.code }})</span>
                <el-button type="primary" link @click="openDrillDown(item)">科室下钻</el-button>
              </div>
            </template>
            <div class="indicator-content">
              <div class="main-value">{{ item.value }}</div>
              <el-divider />
              <div class="traceability">
                <p><strong>计算逻辑 (SQL/公式):</strong></p>
                <p class="sql-text" :title="item.formula">{{ item.formula }}</p>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- Drill Down Dialog -->
    <el-dialog v-model="drillDownVisible" title="指标下钻分析" width="70%">
      <div style="margin-bottom: 15px">
        <el-tag>指标: {{ currentDrillName }} ({{ currentDrillCode }})</el-tag>
        <el-tag type="info" style="margin-left: 10px">时间: {{ dateRange[0] }} ~ {{ dateRange[1] }}</el-tag>
        <el-tag type="warning" style="margin-left: 10px">维度: 科室 (groupBy=B16)</el-tag>
      </div>
      
      <el-table :data="drillDownData" border v-loading="drillLoading" height="400">
        <el-table-column prop="dept_name" label="科室" />
        <el-table-column prop="value" label="数值" />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from '../api/request'
import { ElMessage } from 'element-plus'

// Default to 2020 as requested
const dateRange = ref(['2020-01-01', '2020-12-31'])
const results = ref<any[]>([])
const loading = ref(false)

const drillDownVisible = ref(false)
const drillDownData = ref<any[]>([])
const currentDrillCode = ref('')
const currentDrillName = ref('')
const drillLoading = ref(false)

const calculateAll = async () => {
  loading.value = true
  results.value = []
  try {
    // 1. Fetch Tree from correct API
    const res: any = await axios.get('/indicator/tree')
    let treeData: any[] = []
    
    if (Array.isArray(res)) {
      treeData = res
    } else if (res && res.data) {
      treeData = res.data
    } else if (res && typeof res === 'object') {
       treeData = [res]
    }

    if (!treeData || treeData.length === 0) {
       console.log('No tree data found, attempting to initialize...')
       ElMessage.info('正在初始化数据...')
       try {
         await axios.get('/setup/init-tables')
         await axios.get('/setup/init-more-indicators')
         await axios.get('/setup/init-derived-indicators')
         
         // Retry fetching tree
         const retryRes: any = await axios.get('/indicator/tree')
         if (Array.isArray(retryRes)) {
            treeData = retryRes
         } else if (retryRes && retryRes.data) {
            treeData = retryRes.data
         } else if (retryRes && typeof retryRes === 'object') {
            treeData = [retryRes]
         }
       } catch (initErr) {
         console.error('Auto-initialization failed', initErr)
       }
       
       if (!treeData || treeData.length === 0) {
          ElMessage.warning('未获取到指标树数据，请联系管理员或稍后重试')
          loading.value = false
          return
       } else {
          ElMessage.success('数据初始化成功')
       }
    }

    // 2. Flatten to get leaf nodes
    const indicators: any[] = []
    const traverse = (nodes: any[]) => {
        for (const node of nodes) {
            if (node.children && node.children.length > 0) {
                traverse(node.children)
            } else {
                // It's a leaf node, assuming it's an indicator
                indicators.push(node)
            }
        }
    }
    traverse(treeData)

    if (indicators.length === 0) {
        ElMessage.warning('未找到任何指标项')
        loading.value = false
        return
    }

    ElMessage.info(`发现 ${indicators.length} 个指标，开始计算...`)

    // 3. Execute each indicator
    const promises = indicators.map(async (item) => {
         try {
             // Use the correct API for Indicators: /indicator/{code}/calculate
             const execRes: any = await axios.get(`/indicator/${item.code}/calculate`, {
                params: { 
                    startDate: dateRange.value[0], 
                    endDate: dateRange.value[1] 
                }
             })
             
             let val = 'N/A'
             const responseData = (execRes && execRes.data) ? execRes.data : execRes
             if (responseData !== undefined && responseData !== null) {
                if (typeof responseData === 'object') {
                    val = JSON.stringify(responseData)
                    if (responseData.value !== undefined) val = responseData.value
                    else if (responseData[item.code] !== undefined) val = responseData[item.code]
                } else {
                    val = responseData
                }
             }
             
             return {
                 code: item.code,
                 name: item.name,
                 value: val,
                 formula: item.expression || 'N/A'
             }
         } catch (err) {
             console.error(`Error calculating ${item.code}`, err)
             return {
                 code: item.code,
                 name: item.name,
                 value: 'Error',
                 formula: item.expression || ''
             }
         }
    })

    results.value = await Promise.all(promises)
    ElMessage.success('计算完成')

  } catch (e) {
    ElMessage.error('获取指标树或计算失败')
    console.error(e)
  } finally {
    loading.value = false
  }
}

const openDrillDown = async (item: any) => {
  currentDrillCode.value = item.code
  currentDrillName.value = item.name
  drillDownVisible.value = true
  drillLoading.value = true
  drillDownData.value = []
  
  try {
    // Call the real drill-down API: /indicator/{code}/calculate with groupBy=B16
    const res: any = await axios.get(`/indicator/${item.code}/calculate`, {
      params: {
        startDate: dateRange.value[0],
        endDate: dateRange.value[1],
        groupBy: 'B16' // Group by department
      }
    })
    
    // Determine actual data
    const data = (res && res.data) ? res.data : res

    if (data) {
       if (typeof data === 'object') {
         // Expecting { "DeptName": Value, ... }
         drillDownData.value = Object.keys(data).map(k => ({
           dept_name: k,
           value: data[k]
         }))
       } else {
          // Fallback if data is not an object (unlikely for drill-down)
          drillDownData.value = [{ dept_name: 'Total', value: data }]
       }
    }
  } catch (e) {
    ElMessage.error('下钻失败')
    console.error(e)
  } finally {
    drillLoading.value = false
  }
}

// Auto calculate on mount to show data immediately
onMounted(() => {
  calculateAll()
})
</script>

<style scoped>
.dashboard {
  padding: 20px;
}
.filter-card {
  margin-bottom: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.card-title {
  font-weight: bold;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 150px;
  display: inline-block;
}
.indicator-content {
  text-align: center;
}
.main-value {
  font-size: 24px;
  color: #409EFF;
  font-weight: bold;
  margin: 10px 0;
}
.traceability {
  text-align: left;
  font-size: 12px;
  color: #909399;
}
.sql-text {
  background-color: #f4f4f5;
  padding: 5px;
  border-radius: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  max-height: 60px;
}
</style>
