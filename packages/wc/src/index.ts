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
  MsHapticPadElement,
  MsKeyboardAvoidBarElement,
  MsMobileCameraElement,
  MsMotionSensorCardElement,
  MsOrientationLockBarElement,
  registerBrowserMobileElements,
} from './components/browserMobile';
import {
  MsBarcodeScannerElement,
  MsBrowserAiProbeElement,
  MsFileSystemExplorerElement,
  MsGeolocationRadarElement,
  MsIdlePresenceDetectorElement,
  MsImageTranscoderElement,
  MsPasskeyGuardElement,
  MsPipWindowElement,
  MsScreenRecorderElement,
  MsVoiceInputElement,
  MsWebAudioVisualizerElement,
  MsWebGpuBenchElement,
  registerBrowserParityElements,
} from './components/browserParity';
import {
  MsAddressPickerElement,
  MsAuthCardElement,
  MsBeforeAfterSliderElement,
  MsCheckoutCashierElement,
  MsCommentReviewsElement,
  MsKpiMetricGridElement,
  MsMediaLightboxElement,
  MsPricingTableElement,
  MsProductZoomGalleryElement,
  MsShoppingCartElement,
  registerBusinessCompositeElements,
} from './components/businessComposites';
import {
  MsBarChartElement,
  MsCandlestickChartElement,
  MsFunnelChartElement,
  MsGaugeChartElement,
  MsHeatmapChartElement,
  MsLineChartElement,
  MsPieChartElement,
  MsRadarChartElement,
  MsScatterChartElement,
  MsSparklineElement,
  registerChartElements,
} from './components/charts';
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
  MsApprovalWorkflowElement,
  MsAuditTrailElement,
  MsEnterpriseFormElement,
  MsEnterpriseTableElement,
  MsImportWizardElement,
  MsPermissionMatrixElement,
  registerEnterpriseScenarioElements,
} from './components/enterpriseScenarios';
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
import {
  MsCommandWorkbenchElement,
  MsFileUploadManagerElement,
  MsFlowCanvasElement,
  MsGanttTimelineElement,
  MsImageCropperElement,
  MsRichTextComposerElement,
  MsSplitWorkbenchElement,
  registerScenarioParityElements,
} from './components/scenariosParity';

export const version = '0.1.0';

export {
  applyDocumentLocale,
  detectBrowserLocale,
  getLocale,
  listLocalePacks,
  listLocales,
  registerLocale,
  setActiveLocale,
} from '@magic-scope/core';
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
  MsAddressPickerElement,
  MsAlertElement,
  MsApprovalWorkflowElement,
  MsAuditTrailElement,
  MsAuthCardElement,
  MsAvatarElement,
  MsBadgeElement,
  MsBarChartElement,
  MsBarcodeScannerElement,
  MsBeforeAfterSliderElement,
  MsBreadcrumbElement,
  MsBrowserAiProbeElement,
  MsButtonElement,
  MsButtonGroupElement,
  MsCalendarSchedulerElement,
  MsCandlestickChartElement,
  MsCapabilityMatrixElement,
  MsCardElement,
  MsChatThreadElement,
  MsCheckboxElement,
  MsCheckoutCashierElement,
  MsCommandWorkbenchElement,
  MsCommentReviewsElement,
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
  MsEnterpriseFormElement,
  MsEnterpriseTableElement,
  MsEyeDropperElement,
  MsFileSystemExplorerElement,
  MsFileUploadManagerElement,
  MsFlowCanvasElement,
  MsFormDesignerElement,
  MsFunnelChartElement,
  MsGanttTimelineElement,
  MsGaugeChartElement,
  MsGeolocationRadarElement,
  MsHapticPadElement,
  MsHardwareBridgeElement,
  MsHeatmapChartElement,
  MsIdlePresenceDetectorElement,
  MsImageCropperElement,
  MsImageTranscoderElement,
  MsImportWizardElement,
  MsInfiniteScrollElement,
  MsInputElement,
  MsJsonInspectorElement,
  MsKanbanBoardElement,
  MsKbdElement,
  MsKeyboardAvoidBarElement,
  MsKpiMetricGridElement,
  MsLineChartElement,
  MsLinkElement,
  MsMasonryElement,
  MsMediaLightboxElement,
  MsMobileCameraElement,
  MsMotionSensorCardElement,
  MsNotificationCenterElement,
  MsNumberInputElement,
  MsOpfsDriveElement,
  MsOrgChartElement,
  MsOrientationLockBarElement,
  MsPaginationElement,
  MsPasskeyGuardElement,
  MsPermissionMatrixElement,
  MsPieChartElement,
  MsPipWindowElement,
  MsPopoverElement,
  MsPricingTableElement,
  MsProductZoomGalleryElement,
  MsProFilterBarElement,
  MsProgressElement,
  MsPullToRefreshElement,
  MsQueryBuilderElement,
  MsRadarChartElement,
  MsRadioGroupElement,
  MsRateElement,
  MsResultElement,
  MsRevealElement,
  MsRichTextComposerElement,
  MsScatterChartElement,
  MsScreenRecorderElement,
  MsSegmentedElement,
  MsSelectElement,
  MsShareButtonElement,
  MsShoppingCartElement,
  MsSkeletonElement,
  MsSliderElement,
  MsSparklineElement,
  MsSpinnerElement,
  MsSplitWorkbenchElement,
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
  MsVoiceInputElement,
  MsWakeLockElement,
  MsWebAudioVisualizerElement,
  MsWebGpuBenchElement,
  registerActionElements,
  registerBatch3Elements,
  registerBrowserElements,
  registerBrowserMobileElements,
  registerBrowserParityElements,
  registerBusinessCompositeElements,
  registerChartElements,
  registerCompositeElements,
  registerDisplayElements,
  registerEnterpriseScenarioElements,
  registerExtendedElements,
  registerFeedbackElements,
  registerFeedCompositeElements,
  registerInputElements,
  registerNavigationElements,
  registerProviderElements,
  registerScenarioElements,
  registerScenarioParityElements,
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
  registerBrowserMobileElements();
  registerBrowserParityElements();
  registerScenarioElements();
  registerCompositeElements();
  registerBatch3Elements();
  registerParityLayoutElements();
  registerParityFormElements();
  registerParityNavDataElements();
  registerFeedCompositeElements();
  registerScenarioParityElements();
  registerEnterpriseScenarioElements();
  registerChartElements();
  registerBusinessCompositeElements();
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
    'ms-command-workbench': MsCommandWorkbenchElement;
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
    'ms-file-upload-manager': MsFileUploadManagerElement;
    'ms-flow-canvas': MsFlowCanvasElement;
    'ms-form-designer': MsFormDesignerElement;
    'ms-gantt-timeline': MsGanttTimelineElement;
    'ms-hardware-bridge': MsHardwareBridgeElement;
    'ms-image-cropper': MsImageCropperElement;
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
    'ms-rich-text-composer': MsRichTextComposerElement;
    'ms-segmented': MsSegmentedElement;
    'ms-select': MsSelectElement;
    'ms-share-button': MsShareButtonElement;
    'ms-skeleton': MsSkeletonElement;
    'ms-slider': MsSliderElement;
    'ms-spinner': MsSpinnerElement;
    'ms-split-workbench': MsSplitWorkbenchElement;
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
    'ms-audio-visualizer': MsWebAudioVisualizerElement;
    'ms-barcode-scanner': MsBarcodeScannerElement;
    'ms-browser-ai-probe': MsBrowserAiProbeElement;
    'ms-filesystem-explorer': MsFileSystemExplorerElement;
    'ms-geolocation-radar': MsGeolocationRadarElement;
    'ms-idle-detector': MsIdlePresenceDetectorElement;
    'ms-image-transcoder': MsImageTranscoderElement;
    'ms-passkey-guard': MsPasskeyGuardElement;
    'ms-pip-window': MsPipWindowElement;
    'ms-screen-recorder': MsScreenRecorderElement;
    'ms-voice-input': MsVoiceInputElement;
    'ms-webgpu-bench': MsWebGpuBenchElement;
    'ms-haptic-pad': MsHapticPadElement;
    'ms-motion-sensor-card': MsMotionSensorCardElement;
    'ms-keyboard-avoid-bar': MsKeyboardAvoidBarElement;
    'ms-mobile-camera': MsMobileCameraElement;
    'ms-orientation-lock-bar': MsOrientationLockBarElement;
    'ms-enterprise-form': MsEnterpriseFormElement;
    'ms-enterprise-table': MsEnterpriseTableElement;
    'ms-approval-workflow': MsApprovalWorkflowElement;
    'ms-permission-matrix': MsPermissionMatrixElement;
    'ms-import-wizard': MsImportWizardElement;
    'ms-audit-trail': MsAuditTrailElement;
  }
}
