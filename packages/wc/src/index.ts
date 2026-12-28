/**
 * @magic-scope/wc — 零框架依赖原生 Web Components 组件库。
 * 与 @magic-scope/react、@magic-scope/vue 共享 @magic-scope/core、@magic-scope/styles 与 @magic-scope/tokens。
 */
import {
  MsButtonElement,
  MsButtonGroupElement,
  MsCopyButtonElement,
  MsLinkElement,
  MsToggleElement,
  registerActionElements,
} from './components/actions';
import {
  MsCalendarSchedulerElement,
  MsFormDesignerElement,
  MsHardwareBridgeElement,
  MsOpfsDriveElement,
  registerBatch3Elements,
} from './components/batch3';
import {
  MsCapabilityMatrixElement,
  MsEyeDropperElement,
  MsShareButtonElement,
  MsTabSyncElement,
  MsWakeLockElement,
  registerBrowserElements,
} from './components/browser';
import {
  MsCryptoVaultElement,
  MsDeviceTelemetryElement,
  MsJsonInspectorElement,
  MsQueryBuilderElement,
  registerCompositeElements,
} from './components/composite';
import {
  MsAvatarElement,
  MsBadgeElement,
  MsCardElement,
  MsDividerElement,
  MsEmptyElement,
  MsKbdElement,
  MsStatisticElement,
  MsTagElement,
  registerDisplayElements,
} from './components/display';
import {
  MsDescriptionsElement,
  MsRateElement,
  MsResultElement,
  MsStepsElement,
  MsTimelineElement,
  registerExtendedElements,
} from './components/extended';
import {
  MsAlertElement,
  MsDialogElement,
  MsDrawerElement,
  MsProgressElement,
  MsSkeletonElement,
  MsSpinnerElement,
  MsToasterElement,
  registerFeedbackElements,
  toast,
} from './components/feedback';
import {
  MsChatThreadElement,
  MsInfiniteScrollElement,
  MsMasonryElement,
  MsNotificationCenterElement,
  MsOrgChartElement,
  MsProFilterBarElement,
  MsPullToRefreshElement,
  MsSwipeActionElement,
  registerFeedCompositeElements,
} from './components/feedComposite';
import {
  MsCheckboxElement,
  MsInputElement,
  MsNumberInputElement,
  MsRadioGroupElement,
  MsSelectElement,
  MsSliderElement,
  MsSwitchElement,
  MsTextareaElement,
  registerInputElements,
} from './components/inputs';
import {
  MsAccordionElement,
  MsBreadcrumbElement,
  MsPaginationElement,
  MsPopoverElement,
  MsSegmentedElement,
  MsTabsElement,
  MsTooltipElement,
  registerNavigationElements,
} from './components/navigation';
import { registerParityFormElements } from './components/parityForms';
import { registerParityLayoutElements } from './components/parityLayout';
import { registerParityNavDataElements } from './components/parityNavData';
import {
  MsConfigProviderElement,
  MsRevealElement,
  registerProviderElements,
} from './components/providers';
import {
  MsDataGridElement,
  MsDiffViewerElement,
  MsKanbanBoardElement,
  registerScenarioElements,
} from './components/scenarios';

export const version = '0.1.0';

export { defineElement, hEl, hSvg, MsElement } from './base';
export type { WcRadioOption } from './components/inputs';
export type {
  WcAccordionItem,
  WcBreadcrumbItem,
  WcSegmentedOption,
  WcTabItem,
} from './components/navigation';
export * from './components/parityForms';
export * from './components/parityLayout';
export * from './components/parityNavData';
export {
  MsAccordionElement,
  MsAlertElement,
  MsAvatarElement,
  MsBadgeElement,
  MsBreadcrumbElement,
  MsButtonElement,
  MsButtonGroupElement,
  MsCalendarSchedulerElement,
  MsCapabilityMatrixElement,
  MsCardElement,
  MsChatThreadElement,
  MsCheckboxElement,
  MsConfigProviderElement,
  MsCopyButtonElement,
  MsCryptoVaultElement,
  MsDataGridElement,
  MsDescriptionsElement,
  MsDeviceTelemetryElement,
  MsDialogElement,
  MsDiffViewerElement,
  MsDividerElement,
  MsDrawerElement,
  MsEmptyElement,
  MsEyeDropperElement,
  MsFormDesignerElement,
  MsHardwareBridgeElement,
  MsInfiniteScrollElement,
  MsInputElement,
  MsJsonInspectorElement,
  MsKanbanBoardElement,
  MsKbdElement,
  MsLinkElement,
  MsMasonryElement,
  MsNotificationCenterElement,
  MsNumberInputElement,
  MsOpfsDriveElement,
  MsOrgChartElement,
  MsPaginationElement,
  MsPopoverElement,
  MsProFilterBarElement,
  MsProgressElement,
  MsPullToRefreshElement,
  MsQueryBuilderElement,
  MsRadioGroupElement,
  MsRateElement,
  MsResultElement,
  MsRevealElement,
  MsSegmentedElement,
  MsSelectElement,
  MsShareButtonElement,
  MsSkeletonElement,
  MsSliderElement,
  MsSpinnerElement,
  MsStatisticElement,
  MsStepsElement,
  MsSwipeActionElement,
  MsSwitchElement,
  MsTabSyncElement,
  MsTabsElement,
  MsTagElement,
  MsTextareaElement,
  MsTimelineElement,
  MsToasterElement,
  MsToggleElement,
  MsTooltipElement,
  MsWakeLockElement,
  registerActionElements,
  registerBatch3Elements,
  registerBrowserElements,
  registerCompositeElements,
  registerDisplayElements,
  registerExtendedElements,
  registerFeedbackElements,
  registerFeedCompositeElements,
  registerInputElements,
  registerNavigationElements,
  registerProviderElements,
  registerScenarioElements,
  toast,
};

/** 一键幂等注册全部 `<ms-*>` 原生自定义元素（SSR / HMR 安全）。 */
export function registerAll(): void {
  registerActionElements();
  registerInputElements();
  registerDisplayElements();
  registerFeedbackElements();
  registerNavigationElements();
  registerProviderElements();
  registerExtendedElements();
  registerBrowserElements();
  registerScenarioElements();
  registerCompositeElements();
  registerBatch3Elements();
  registerParityLayoutElements();
  registerParityFormElements();
  registerParityNavDataElements();
  registerFeedCompositeElements();
}

declare global {
  interface HTMLElementTagNameMap {
    'ms-accordion': MsAccordionElement;
    'ms-alert': MsAlertElement;
    'ms-avatar': MsAvatarElement;
    'ms-badge': MsBadgeElement;
    'ms-breadcrumb': MsBreadcrumbElement;
    'ms-button': MsButtonElement;
    'ms-button-group': MsButtonGroupElement;
    'ms-calendar-scheduler': MsCalendarSchedulerElement;
    'ms-capability-matrix': MsCapabilityMatrixElement;
    'ms-card': MsCardElement;
    'ms-chat-thread': MsChatThreadElement;
    'ms-checkbox': MsCheckboxElement;
    'ms-config-provider': MsConfigProviderElement;
    'ms-copy-button': MsCopyButtonElement;
    'ms-crypto-vault': MsCryptoVaultElement;
    'ms-data-grid': MsDataGridElement;
    'ms-descriptions': MsDescriptionsElement;
    'ms-device-telemetry': MsDeviceTelemetryElement;
    'ms-dialog': MsDialogElement;
    'ms-diff-viewer': MsDiffViewerElement;
    'ms-divider': MsDividerElement;
    'ms-drawer': MsDrawerElement;
    'ms-empty': MsEmptyElement;
    'ms-eye-dropper': MsEyeDropperElement;
    'ms-form-designer': MsFormDesignerElement;
    'ms-hardware-bridge': MsHardwareBridgeElement;
    'ms-infinite-scroll': MsInfiniteScrollElement;
    'ms-input': MsInputElement;
    'ms-json-inspector': MsJsonInspectorElement;
    'ms-kanban-board': MsKanbanBoardElement;
    'ms-kbd': MsKbdElement;
    'ms-link': MsLinkElement;
    'ms-masonry': MsMasonryElement;
    'ms-notification-center': MsNotificationCenterElement;
    'ms-number-input': MsNumberInputElement;
    'ms-opfs-drive': MsOpfsDriveElement;
    'ms-org-chart': MsOrgChartElement;
    'ms-pagination': MsPaginationElement;
    'ms-popover': MsPopoverElement;
    'ms-pro-filter-bar': MsProFilterBarElement;
    'ms-progress': MsProgressElement;
    'ms-pull-to-refresh': MsPullToRefreshElement;
    'ms-query-builder': MsQueryBuilderElement;
    'ms-radio-group': MsRadioGroupElement;
    'ms-rate': MsRateElement;
    'ms-result': MsResultElement;
    'ms-reveal': MsRevealElement;
    'ms-segmented': MsSegmentedElement;
    'ms-select': MsSelectElement;
    'ms-share-button': MsShareButtonElement;
    'ms-skeleton': MsSkeletonElement;
    'ms-slider': MsSliderElement;
    'ms-spinner': MsSpinnerElement;
    'ms-statistic': MsStatisticElement;
    'ms-steps': MsStepsElement;
    'ms-swipe-action': MsSwipeActionElement;
    'ms-switch': MsSwitchElement;
    'ms-tab-sync': MsTabSyncElement;
    'ms-tabs': MsTabsElement;
    'ms-tag': MsTagElement;
    'ms-textarea': MsTextareaElement;
    'ms-timeline': MsTimelineElement;
    'ms-toaster': MsToasterElement;
    'ms-toggle': MsToggleElement;
    'ms-tooltip': MsTooltipElement;
    'ms-wake-lock': MsWakeLockElement;
  }
}
