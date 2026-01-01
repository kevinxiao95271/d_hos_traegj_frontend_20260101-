<template>
  <div class="indicator-management">
    <el-container>
      <el-aside width="400px" class="tree-aside">
        <div class="tree-header">
          <span>指标体系 (Source: verify-indicators)</span>
          <el-button type="primary" link @click="fetchTree" :loading="loading">刷新</el-button>
        </div>
        <el-tree
          ref="treeRef"
          :data="treeData"
          node-key="code"
          default-expand-all
          :expand-on-click-node="false"
          :props="{ label: 'name', children: 'children' }"
          @node-click="handleNodeClick"
        >
          <template #default="{ node, data }">
            <span class="custom-tree-node">
              <span :title="node.label">{{ node.label }}</span>
              <span style="font-size: 12px; color: #999; margin-left: 5px">{{ data.code }}</span>
            </span>
          </template>
        </el-tree>
      </el-aside>
      
      <el-main>
        <div v-if="currentIndicator" class="indicator-detail">
          <el-descriptions title="指标详情" border :column="1">
            <el-descriptions-item label="指标代码">{{ currentIndicator.code }}</el-descriptions-item>
            <el-descriptions-item label="指标名称">{{ currentIndicator.name }}</el-descriptions-item>
            <el-descriptions-item label="计算公式">
               <el-input type="textarea" v-model="currentIndicator.expression" :rows="4" readonly />
            </el-descriptions-item>
            <el-descriptions-item label="类型">
               <el-tag>{{ currentIndicator.type === 1 ? '原子指标' : '复合指标' }}</el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </div>
        <el-empty v-else description="请选择左侧指标查看详情" />
      </el-main>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from '../api/request'
import { ElMessage } from 'element-plus'

interface IndicatorNode {
  code: string
  name: string
  expression: string
  type: number
  children?: IndicatorNode[]
}

const treeData = ref<IndicatorNode[]>([])
const currentIndicator = ref<IndicatorNode | null>(null)
const loading = ref(false)

const fetchTree = async () => {
  loading.value = true
  try {
    let res: any = await axios.get('/indicator/tree')
    
    // Auto-init if empty
    if (!res || (Array.isArray(res) && res.length === 0) || (res.data && Array.isArray(res.data) && res.data.length === 0)) {
        console.log('Indicator Tree empty, initializing...')
        ElMessage.info('正在初始化数据...')
        try {
           await axios.get('/setup/init-tables')
           await axios.get('/setup/init-more-indicators')
           await axios.get('/setup/init-derived-indicators')
           res = await axios.get('/indicator/tree')
           ElMessage.success('数据初始化成功')
        } catch (err) {
           console.error('Auto-init failed', err)
        }
    }

    if (res) {
      // Handle array directly or wrapped in data
      if (Array.isArray(res)) {
        treeData.value = res
      } else if (res.data) {
        treeData.value = res.data
      } else if (typeof res === 'object') {
        // Fallback for object-like root
        treeData.value = [res]
      }
    }
  } catch (e) {
    ElMessage.error('获取指标树失败')
    console.error(e)
  } finally {
    loading.value = false
  }
}

const handleNodeClick = (data: IndicatorNode) => {
  currentIndicator.value = data
}

onMounted(() => {
  fetchTree()
})
</script>

<style scoped>
.indicator-management {
  height: 100%;
}
.tree-aside {
  border-right: 1px solid #dcdfe6;
  padding: 10px;
  background-color: #fff;
  overflow: auto;
}
.tree-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  font-weight: bold;
}
.custom-tree-node {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  padding-right: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.indicator-detail {
  padding: 20px;
  background-color: #fff;
}
</style>
