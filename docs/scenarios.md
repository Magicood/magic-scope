# 复合场景与企业级重度引擎（28 项）

`magic-scope` 不止提供基础控件，还在 `@magic-scope/core` 中纯手写了 **28 大企业级重度业务、高复杂度工作台与移动端手势状态机**，并在 `@magic-scope/react/scenarios`、`@magic-scope/vue` 与 `@magic-scope/wc` 三个框架包中实现了 **28/28 全量对齐** 与 9 语种内置 i18n。

> 在线互动体验：[打开复杂场景实验室](https://magicood.github.io/magic-scope/#/~scenarios)

## 企业级重度业务 6 件套（新增）

| 能力 | React / Vue 组件 | Web Components 标签 | 核心机制 |
| --- | --- | --- | --- |
| 多步联动与子表表单 | `EnterpriseForm` | `<ms-enterprise-form>` | 多步向导、显隐/禁用/动态选项联动、可重复明细子表实时汇总、跨字段校验、外部 Zod/Valibot 适配器与本地草稿恢复 |
| 多级表头树形表格 | `EnterpriseTable` | `<ms-enterprise-table>` | N 级分组表头自动算 `rowSpan`/`colSpan`、左右固定列偏移、拖拽调宽本地持久化、树形异步懒加载、行内编辑、汇总行与 CSV 导出 |
| 条件审批流与仿真 | `ApprovalWorkflow` | `<ms-approval-workflow>` | 多分支条件路由、会签（AND）/ 或签（OR）、抄送、SLA 升级与实时路径仿真推演沙箱 |
| RBAC 权限与脱敏矩阵 | `PermissionMatrix` | `<ms-permission-matrix>` | 角色继承防环解析、模块×动作级联勾选、双角色差异 Diff、数据范围（全量/部门/本人）与字段脱敏预览 |
| CSV 清洗导入向导 | `ImportWizard` | `<ms-import-wizard>` | 零依赖 RFC 4180 解析器、模糊列映射、逐行校验判重、仅看错误行修复与一键自动清洗 |
| 审计追踪与快照回滚 | `AuditTrail` | `<ms-audit-trail>` | 风险分级检索、对象 `before → after` 字段级结构化 Diff、追加式不可篡改快照回滚与合规报告导出 |

## 移动端与信息流交互（8 项）

| 能力 | React / Vue 组件 | Web Components 标签 | 核心机制 |
| --- | --- | --- | --- |
| 下拉刷新 | `PullToRefresh` | `<ms-pull-to-refresh>` | 阻尼橡皮筋下拉、阈值吸附回弹、加载完成平滑归位，支持触屏与鼠标拖拽 |
| 上拉加载 | `InfiniteScroll` | `<ms-infinite-scroll>` | `IntersectionObserver` 哨兵触底自动翻页，附带异常重试与到底提示 |
| 滑动操作 | `SwipeAction` | `<ms-swipe-action>` | 左右侧动作抽屉平滑阻尼展开与自动吸附，防纵向滚动误触 |
| 响应式瀑布流 | `Masonry` | `<ms-masonry>` | 自研最短列贪心分栏算法，随容器宽度自适应列数 |
| 通知中心 | `NotificationCenter` | `<ms-notification-center>` | 分组筛选、免打扰开关、单条/一键已读、删除与快捷回跳动作 |
| AI 对话流 | `ChatThread` | `<ms-chat-thread>` | 流式消息气泡、快捷指令胶囊、代码片段一键复制与行内动作执行 |
| 多维筛选栏 | `ProFilterBar` | `<ms-pro-filter-bar>` | 关键字检索 + 多条件组合 + 保存自定义视图 + 一键重置 |
| 组织架构图 | `OrgChart` | `<ms-org-chart>` | 纯 CSS/树结构递归拓扑，支持节点展开/折叠、人员统计与点击聚焦 |

## 企业级工作台与数据引擎（14 项）

| 能力 | React / Vue 组件 | Web Components 标签 | 核心机制 |
| --- | --- | --- | --- |
| 万级虚拟表格 | `DataGrid` | `<ms-data-grid>` | 固定高度可视窗虚拟滚动，稳定承载 10,000+ 行排序、多选与实时筛选 |
| 敏捷看板 | `KanbanBoard` | `<ms-kanban-board>` | 多泳道列、WIP 在制品上限守卫、拖拽/流转与撤销栈 |
| 节点工作流 | `FlowCanvas` | `<ms-flow-canvas>` | 自研 DAG 有向无环图校验、贝塞尔连线与拖拽排布 |
| 代码对比 | `DiffViewer` | `<ms-diff-viewer>` | 自研 LCS 最长公共子序列算法，支持并排（Split）与统一（Unified）视图 |
| 块级编辑器 | `RichTextComposer` | `<ms-rich-text-composer>` | `/` 斜杠指令菜单、多类型块切换与序列化输出 |
| 嵌套规则构建器 | `QueryBuilder` | `<ms-query-builder>` | `AND / OR` 多层逻辑组嵌套，实时编译为结构化 AST 与伪 SQL |
| 甘特排期图 | `GanttTimeline` | `<ms-gantt-timeline>` | 任务时间条、进度与里程碑排布，窄屏自动收敛标签列宽 |
| JSON 审查树 | `JsonInspector` | `<ms-json-inspector>` | 递归展开折叠、路径高亮与值类型着色 |
| IDE 分屏工作台 | `SplitWorkbench` | `<ms-split-workbench>` | 二叉树嵌套分栏、可拖拽调节比例与动态拆合面板 |
| 防重叠日程排班 | `CalendarScheduler` | `<ms-calendar-scheduler>` | 扫描线冲突检测与多泳道防重叠排版，移动端支持内部横向滚动 |
| 图像裁剪工作台 | `ImageCropper` | `<ms-image-cropper>` | Canvas 选区裁剪、旋转、镜像翻转、滤镜调节与一键导出 |
| 分片秒传队列 | `FileUploadManager` | `<ms-file-upload-manager>` | Web Crypto SHA-256 哈希秒传、分片断点续传与离线队列降级 |
| 表单设计器 | `FormDesigner` | `<ms-form-designer>` | 组件箱 / 可视化画布 / 属性检查器三栏联动，实时导出 JSON Schema |
| ⌘K 命令工作台 | `CommandWorkbench` | `<ms-command-workbench>` | 全局快捷键、模糊匹配高亮与多级钻取子菜单 |

## 使用示例

```tsx
import { DataGrid, PullToRefresh, SwipeAction } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

export function IncidentFeed() {
  return (
    <PullToRefresh onRefresh={async () => await fetchLatest()}>
      <SwipeAction
        rightActions={[
          { key: 'silence', label: '静默', tone: 'warning', onClick: () => {} },
          { key: 'resolve', label: '恢复', tone: 'success', onClick: () => {} },
        ]}
      >
        <div>边缘网关延迟告警 #4200</div>
      </SwipeAction>
    </PullToRefresh>
  );
}
```
