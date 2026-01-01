<template>
  <div>
    <h1>数据集管理</h1>
    <el-card>
      <template #header>
        <div class="card-header">
          <span>系统数据表 (从规则引擎推断)</span>
          <el-button type="primary" @click="fetchData" :loading="loading">刷新</el-button>
        </div>
      </template>
      <el-table :data="datasets" border style="margin-top: 20px" v-loading="loading">
        <el-table-column type="index" label="序号" width="60" />
        <el-table-column prop="name" label="表名" />
        <el-table-column prop="source" label="来源规则" show-overflow-tooltip />
        <el-table-column label="操作">
          <template #default="scope">
            <el-button type="primary" link disabled>预览 (暂无API)</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from '../api/request'

interface Dataset {
  name: string
  source: string
}

const datasets = ref<Dataset[]>([])
const loading = ref(false)

const fetchData = async () => {
  loading.value = true
  try {
    // 1. Initialize tables first - REMOVED to prevent data reset
    // await axios.get('/setup/init-tables')
    
    // 2. Get indicators/rules to infer table names
    const res: any = await axios.get('/setup/verify-indicators')
    
    // 3. Parse SQL to find table names (Simple regex)
    const tables = new Set<string>()
    const tableSourceMap = new Map<string, string>()
    
    const data = (res && res.data) ? res.data : res

    if (data) {
      Object.keys(data).forEach(key => {
        const sql = data[key].querySql.toUpperCase()
        // Match FROM word followed by table name
        const matches = sql.match(/FROM\s+([A-Z0-9_]+)/g)
        if (matches) {
          matches.forEach((match: string) => {
            const tableName = match.replace('FROM', '').trim()
            tables.add(tableName)
            if (!tableSourceMap.has(tableName)) {
              tableSourceMap.set(tableName, key)
            }
          })
        }
        // Match JOIN word followed by table name
        const joinMatches = sql.match(/JOIN\s+([A-Z0-9_]+)/g)
        if (joinMatches) {
          joinMatches.forEach((match: string) => {
             const tableName = match.replace('JOIN', '').trim()
             tables.add(tableName)
             if (!tableSourceMap.has(tableName)) {
              tableSourceMap.set(tableName, key)
            }
          })
        }
      })
    }

    datasets.value = Array.from(tables).map(name => ({
      name,
      source: `Rule: ${tableSourceMap.get(name)}`
    }))

  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
