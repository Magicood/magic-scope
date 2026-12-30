/**
 * i18n 文案字典键集与 zh-CN 默认语言包 —— 纯数据、零框架依赖、全框架唯一真相源。
 */

/** 一条文案 = 字符串模板,支持 `{name}` 占位。纯数据,译者可改。 */
export type Message = string;

/** 插值变量。 */
export type MessageVars = Record<string, string | number>;

/** 文字书写方向。 */
export type TextDirection = 'ltr' | 'rtl';

/** 全部文案 key(119 项)。新增面向用户文案时在此登记,避免散落硬编码。 */
export type MessageKey =
  | 'input.clear'
  | 'input.password.show'
  | 'input.password.hide'
  | 'alert.close'
  | 'avatar.status.online'
  | 'avatar.status.offline'
  | 'avatar.status.busy'
  | 'avatar.status.away'
  | 'label.optional'
  | 'label.required'
  | 'typography.copy'
  | 'typography.copied'
  | 'typography.expand'
  | 'typography.collapse'
  | 'typography.permalink'
  | 'link.newWindow'
  | 'empty.description'
  | 'segmented.label'
  | 'rate.label'
  | 'rate.valueText'
  | 'result.title.404'
  | 'result.title.403'
  | 'result.title.500'
  | 'select.placeholder'
  | 'select.empty'
  | 'select.loading'
  | 'select.search'
  | 'select.removeTag'
  | 'table.empty'
  | 'table.selectAll'
  | 'table.selectRow'
  | 'table.selectionColumn'
  | 'numberInput.increment'
  | 'numberInput.decrement'
  | 'pagination.nav'
  | 'pagination.prev'
  | 'pagination.next'
  | 'pagination.page'
  | 'pagination.sizeLabel'
  | 'pagination.pageSize'
  | 'pagination.jump'
  | 'breadcrumb.nav'
  | 'breadcrumb.expand'
  | 'anchor.nav'
  | 'navigationMenu.nav'
  | 'dialog.close'
  | 'drawer.close'
  | 'alertDialog.confirm'
  | 'alertDialog.cancel'
  | 'popconfirm.confirm'
  | 'popconfirm.cancel'
  | 'table.expandRow'
  | 'table.collapseRow'
  | 'table.expandColumn'
  | 'tabs.add'
  | 'tag.remove'
  | 'timeline.pending'
  | 'toast.close'
  | 'toaster.region'
  | 'spinner.label'
  | 'progress.label'
  | 'statistic.trendUp'
  | 'statistic.trendDown'
  | 'form.required'
  | 'form.min'
  | 'form.max'
  | 'form.minLength'
  | 'form.maxLength'
  | 'form.pattern'
  | 'form.email'
  | 'form.url'
  | 'form.validating'
  | 'form.errorSummary'
  | 'datePicker.placeholder'
  | 'datePicker.rangeStart'
  | 'datePicker.rangeEnd'
  | 'datePicker.clear'
  | 'datePicker.today'
  | 'datePicker.prevMonth'
  | 'datePicker.nextMonth'
  | 'datePicker.prevYear'
  | 'datePicker.nextYear'
  | 'datePicker.selectMonthYear'
  | 'pinInput.label'
  | 'pinInput.cell'
  | 'backTop.label'
  | 'upload.trigger'
  | 'upload.hint'
  | 'upload.remove'
  | 'upload.retry'
  | 'upload.uploading'
  | 'upload.preview'
  | 'colorPicker.hue'
  | 'colorPicker.alpha'
  | 'splitter.resize'
  | 'timePicker.now'
  | 'timePicker.confirm'
  | 'timePicker.placeholder'
  | 'timePicker.hour'
  | 'timePicker.minute'
  | 'timePicker.second'
  | 'timePicker.meridiem'
  | 'carousel.previous'
  | 'carousel.next'
  | 'carousel.goToSlide'
  | 'transfer.search'
  | 'transfer.empty'
  | 'tour.next'
  | 'tour.prev'
  | 'tour.skip'
  | 'tour.finish'
  | 'tour.stepOf'
  | 'image.error'
  | 'image.preview'
  | 'image.zoomIn'
  | 'image.zoomOut'
  | 'image.rotate'
  | 'image.reset'
  | 'image.close'
  | 'scenario.pullToRefresh'
  | 'scenario.releaseToRefresh'
  | 'scenario.refreshing'
  | 'scenario.loadMore'
  | 'scenario.noMore'
  | 'scenario.search'
  | 'scenario.undo'
  | 'scenario.redo'
  | 'scenario.markAllRead'
  | 'scenario.unreadOnly'
  | 'browser.native'
  | 'browser.fallback'
  | 'browser.unsupported'
  | 'browser.rescan'
  | 'browser.mobileFirst'
  | 'browser.desktopOnly'
  | 'enterprise.prevStep'
  | 'enterprise.nextStep'
  | 'enterprise.submit'
  | 'enterprise.reset'
  | 'enterprise.saveDraft'
  | 'enterprise.clearDraft'
  | 'enterprise.draftSaved'
  | 'enterprise.addRow'
  | 'enterprise.removeRow'
  | 'enterprise.duplicateRow'
  | 'enterprise.subtotal'
  | 'enterprise.grandTotal'
  | 'enterprise.errorsFound'
  | 'enterprise.exportCsv'
  | 'enterprise.exportJson'
  | 'enterprise.columns'
  | 'enterprise.pinLeft'
  | 'enterprise.pinRight'
  | 'enterprise.unpin'
  | 'enterprise.summary'
  | 'enterprise.simulate'
  | 'enterprise.compareRoles'
  | 'enterprise.allow'
  | 'enterprise.deny'
  | 'enterprise.errorsOnly'
  | 'enterprise.allRows'
  | 'enterprise.autoFix'
  | 'enterprise.commitImport'
  | 'enterprise.rollback'
  | 'enterprise.before'
  | 'enterprise.after';

/** 完整字典:每个 key 都有值。 */
export type Messages = Record<MessageKey, Message>;

/** 覆盖用的部分字典(strict + noUncheckedIndexedAccess 兼容)。 */
export type PartialMessages = { readonly [K in MessageKey]?: Message | undefined };

/** 语言包元数据(含书写方向 dir,支持 RTL)。 */
export interface LocalePack {
  readonly locale: string;
  readonly label?: string | undefined;
  readonly dir: TextDirection;
  readonly messages: Messages;
}

/** zh-CN 默认全集。纯数据。 */
export const defaultMessages: Messages = {
  'input.clear': '清除',
  'input.password.show': '显示密码',
  'input.password.hide': '隐藏密码',
  'alert.close': '关闭',
  'avatar.status.online': '在线',
  'avatar.status.offline': '离线',
  'avatar.status.busy': '忙碌',
  'avatar.status.away': '离开',
  'label.optional': '可选',
  'label.required': '必填',
  'typography.copy': '复制',
  'typography.copied': '已复制',
  'typography.expand': '展开',
  'typography.collapse': '收起',
  'typography.permalink': '永久链接',
  'link.newWindow': '(在新窗口打开)',
  'empty.description': '暂无数据',
  'segmented.label': '分段选择',
  'rate.label': '评分',
  'rate.valueText': '{count} 分中的 {value} 分',
  'result.title.404': '页面不存在',
  'result.title.403': '无权访问',
  'result.title.500': '服务器开小差了',
  'select.placeholder': '请选择…',
  'select.empty': '无匹配项',
  'select.loading': '加载中…',
  'select.search': '搜索…',
  'select.removeTag': '移除 {label}',
  'table.empty': '暂无数据',
  'table.selectAll': '全选',
  'table.selectRow': '选择第 {index} 行',
  'table.selectionColumn': '选择',
  'numberInput.increment': '增加',
  'numberInput.decrement': '减少',
  'pagination.nav': '分页',
  'pagination.prev': '上一页',
  'pagination.next': '下一页',
  'pagination.page': '第 {page} 页',
  'pagination.sizeLabel': '每页条数',
  'pagination.pageSize': '{size} / 页',
  'pagination.jump': '跳至',
  'breadcrumb.nav': '面包屑',
  'breadcrumb.expand': '展开省略的 {count} 项',
  'anchor.nav': '页内导航',
  'navigationMenu.nav': '主导航',
  'dialog.close': '关闭',
  'drawer.close': '关闭',
  'alertDialog.confirm': '确定',
  'alertDialog.cancel': '取消',
  'popconfirm.confirm': '确定',
  'popconfirm.cancel': '取消',
  'table.expandRow': '展开第 {index} 行',
  'table.collapseRow': '收起第 {index} 行',
  'table.expandColumn': '展开',
  'tabs.add': '新增标签',
  'tag.remove': '移除',
  'timeline.pending': '进行中…',
  'toast.close': '关闭',
  'toaster.region': '通知',
  'spinner.label': '加载中',
  'progress.label': '进度',
  'statistic.trendUp': '上升',
  'statistic.trendDown': '下降',
  'form.required': '此项为必填项',
  'form.min': '不能小于 {min}',
  'form.max': '不能大于 {max}',
  'form.minLength': '至少需要 {min} 个字符',
  'form.maxLength': '最多 {max} 个字符',
  'form.pattern': '格式不正确',
  'form.email': '请输入有效的邮箱地址',
  'form.url': '请输入有效的网址',
  'form.validating': '校验中…',
  'form.errorSummary': '表单有 {count} 处错误',
  'datePicker.placeholder': '请选择日期',
  'datePicker.rangeStart': '开始日期',
  'datePicker.rangeEnd': '结束日期',
  'datePicker.clear': '清除',
  'datePicker.today': '今天',
  'datePicker.prevMonth': '上个月',
  'datePicker.nextMonth': '下个月',
  'datePicker.prevYear': '上一年',
  'datePicker.nextYear': '下一年',
  'datePicker.selectMonthYear': '选择年月',
  'pinInput.label': '验证码输入',
  'pinInput.cell': '{label} 第 {index} 位',
  'backTop.label': '回到顶部',
  'upload.trigger': '点击或拖拽文件到此区域上传',
  'upload.hint': '支持单个或批量上传',
  'upload.remove': '删除',
  'upload.retry': '重试',
  'upload.uploading': '上传中',
  'upload.preview': '预览',
  'colorPicker.hue': '色相',
  'colorPicker.alpha': '透明度',
  'splitter.resize': '拖动调整大小',
  'timePicker.now': '此刻',
  'timePicker.confirm': '确定',
  'timePicker.placeholder': '请选择时间',
  'timePicker.hour': '时',
  'timePicker.minute': '分',
  'timePicker.second': '秒',
  'timePicker.meridiem': '上午/下午',
  'carousel.previous': '上一张',
  'carousel.next': '下一张',
  'carousel.goToSlide': '跳到第 {index} 张',
  'transfer.search': '搜索',
  'transfer.empty': '列表为空',
  'tour.next': '下一步',
  'tour.prev': '上一步',
  'tour.skip': '跳过',
  'tour.finish': '完成',
  'tour.stepOf': '第 {current} / {total} 步',
  'image.error': '图片加载失败',
  'image.preview': '预览',
  'image.zoomIn': '放大',
  'image.zoomOut': '缩小',
  'image.rotate': '旋转',
  'image.reset': '还原',
  'image.close': '关闭',
  'scenario.pullToRefresh': '下拉刷新',
  'scenario.releaseToRefresh': '松开立即刷新',
  'scenario.refreshing': '刷新中…',
  'scenario.loadMore': '加载更多',
  'scenario.noMore': '没有更多数据',
  'scenario.search': '搜索…',
  'scenario.undo': '撤销',
  'scenario.redo': '重做',
  'scenario.markAllRead': '全部标为已读',
  'scenario.unreadOnly': '仅看未读',
  'browser.native': '原生支持',
  'browser.fallback': '降级可用',
  'browser.unsupported': '暂不支持',
  'browser.rescan': '重新探测',
  'browser.mobileFirst': '移动优先',
  'browser.desktopOnly': '仅桌面',
  'enterprise.prevStep': '上一步',
  'enterprise.nextStep': '下一步',
  'enterprise.submit': '提交审批',
  'enterprise.reset': '重置',
  'enterprise.saveDraft': '暂存草稿',
  'enterprise.clearDraft': '清除草稿',
  'enterprise.draftSaved': '草稿已保存至本地',
  'enterprise.addRow': '新增明细行',
  'enterprise.removeRow': '删除',
  'enterprise.duplicateRow': '复制',
  'enterprise.subtotal': '小计',
  'enterprise.grandTotal': '合计总额',
  'enterprise.errorsFound': '存在 {count} 处待修正项',
  'enterprise.exportCsv': '导出 CSV',
  'enterprise.exportJson': '导出 JSON',
  'enterprise.columns': '列设置',
  'enterprise.pinLeft': '左固定',
  'enterprise.pinRight': '右固定',
  'enterprise.unpin': '取消固定',
  'enterprise.summary': '汇总',
  'enterprise.simulate': '仿真推演路径',
  'enterprise.compareRoles': '角色权限对比',
  'enterprise.allow': '允许',
  'enterprise.deny': '拒绝',
  'enterprise.errorsOnly': '仅看错误行',
  'enterprise.allRows': '全部数据',
  'enterprise.autoFix': '一键自动清洗',
  'enterprise.commitImport': '确认入库',
  'enterprise.rollback': '回滚此快照',
  'enterprise.before': '变更前',
  'enterprise.after': '变更后',
};

export const zhCNLocale: LocalePack = {
  locale: 'zh-CN',
  label: '简体中文',
  dir: 'ltr',
  messages: defaultMessages,
};
