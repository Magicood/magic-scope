// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConfigProvider } from '../components/ConfigProvider';
import {
  ApprovalWorkflow,
  AuditTrail,
  EnterpriseForm,
  EnterpriseTable,
  ImportWizard,
  PermissionMatrix,
} from './EnterpriseModules';

describe('@magic-scope/react/scenarios Enterprise 6 件套与内置多语种', () => {
  it('EnterpriseForm 渲染多步表单并响应日语内置 i18n 与 RTL 阿拉伯语', () => {
    const { rerender } = render(
      <ConfigProvider locale="ja-JP">
        <EnterpriseForm />
      </ConfigProvider>,
    );
    expect(screen.getByText('下書き保存')).toBeInTheDocument();
    expect(screen.getByText('次へ')).toBeInTheDocument();

    rerender(
      <ConfigProvider locale="ar-SA">
        <EnterpriseForm />
      </ConfigProvider>,
    );
    expect(screen.getByText('حفظ كمسودة')).toBeInTheDocument();
  });

  it('EnterpriseTable / ApprovalWorkflow / PermissionMatrix / ImportWizard / AuditTrail 均正常渲染与交互', () => {
    render(
      <>
        <EnterpriseTable />
        <ApprovalWorkflow />
        <PermissionMatrix />
        <ImportWizard />
        <AuditTrail />
      </>,
    );
    expect(screen.getByText('营收与预算（万元）')).toBeInTheDocument();
    expect(screen.getAllByText(/财务 \+ 法务联合会签/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('138****21')).toBeInTheDocument();

    fireEvent.click(screen.getByText('一键自动清洗'));
    expect(screen.getByText(/Valid 2/)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/回滚此快照/));
    expect(screen.getByText(/4 audit events/)).toBeInTheDocument();
  });
});
