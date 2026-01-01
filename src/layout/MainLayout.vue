<template>
  <el-container class="layout-container">
    <el-aside width="220px">
      <el-menu router :default-active="$route.path" class="el-menu-vertical">
        <el-menu-item index="/dashboard">
          <el-icon><DataLine /></el-icon>
          <span>指标统计看板</span>
        </el-menu-item>
        <el-menu-item index="/data-entry">
          <el-icon><Edit /></el-icon>
          <span>数据录入 & 质检</span>
        </el-menu-item>
        <el-menu-item index="/datasets">
          <el-icon><Files /></el-icon>
          <span>数据集管理</span>
        </el-menu-item>
        <el-menu-item index="/indicator-items">
          <el-icon><List /></el-icon>
          <span>指标项管理</span>
        </el-menu-item>
        <el-menu-item index="/indicators">
          <el-icon><TrendCharts /></el-icon>
          <span>指标管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header>
        <h2>D-HOS Indicator System</h2>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout-container {
  height: 100vh;
}
.el-menu-vertical {
  height: 100%;
  border-right: none;
}
.el-header {
  background-color: #f5f7fa;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e6e6e6;
}
.el-aside {
  background-color: #fff;
  border-right: 1px solid #e6e6e6;
}
</style>
