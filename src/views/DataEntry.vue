<template>
  <div>
    <h1>数据录入 & 质检</h1>
    <el-alert title="说明: 由于后端仅提供质检/指标接口，暂无法展示原始数据行。以下展示后端规则引擎执行结果。" type="info" show-icon style="margin-bottom: 20px" />
    
    <el-card>
      <template #header>
        <div class="card-header">
          <span>质检规则执行结果 (Mock数据已移除，使用真实接口)</span>
          <el-button type="primary" @click="runValidation" :loading="loading">执行质检</el-button>
        </div>
      </template>
      
      <div v-if="validationResults.length > 0">
        <el-row :gutter="20" style="margin-bottom: 20px">
           <el-col :span="8">
             <el-statistic title="涉及规则数" :value="validationResults.length" />
           </el-col>
           <el-col :span="8">
             <el-statistic title="命中记录总数 (Value)" :value="totalErrors" value-style="color: red" />
           </el-col>
        </el-row>

        <el-table :data="validationResults" border height="500">
          <el-table-column prop="code" label="规则/指标代码" width="120" />
          <el-table-column prop="value" label="命中数/值" width="100">
             <template #default="scope">
                <span :style="{ color: scope.row.value > 0 ? 'red' : 'green' }">{{ scope.row.value }}</span>
             </template>
          </el-table-column>
          <el-table-column prop="sql" label="执行逻辑 (SQL)" show-overflow-tooltip />
        </el-table>
      </div>
      <el-empty v-else description="点击执行质检获取结果" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from '../api/request'
import { ElMessage } from 'element-plus'

interface ValidationResult {
  code: string
  sql: string
  value: number
}

const loading = ref(false)
const validationResults = ref<ValidationResult[]>([])

const totalErrors = computed(() => {
  return validationResults.value.reduce((sum, item) => sum + item.value, 0)
})

const runValidation = async () => {
  loading.value = true
  try {
    const res: any = await axios.get('/setup/verify-indicators')
    // Transform map to array
    const data = (res && res.data) ? res.data : res
    if (data) {
      validationResults.value = Object.keys(data).map(key => ({
        code: key,
        sql: data[key].querySql,
        value: data[key].value
      }))
      ElMessage.success('质检完成')
    }
  } catch (e) {
    ElMessage.error('质检失败')
    console.error(e)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
