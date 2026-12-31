'use client';

import { Button, confirmModal, Icon, toast } from '@lobehub/ui';
import { Form, type FormGroupItem, useForm } from '@lobehub/ui/form';
import { HardDriveDownload } from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import AccountDeletion from '@/business/client/features/AccountDeletion';
import { useTransferAgentsFormItem } from '@/business/client/hooks/useTransferAgentsFormItem';
import { FORM_STYLE } from '@/const/layoutTokens';
import { useDataExportItem } from '@/features/DataExporter/useDataExportItem';
import DataImporter from '@/features/DataImporter';
import { SettingsSearchAnchor } from '@/features/SettingsSearch/anchor';
import { useServerConfigStore } from '@/store/serverConfig';
import { serverConfigSelectors } from '@/store/serverConfig/selectors';
import { useUserStore } from '@/store/user';

const AdvancedActions = () => {
  const { t } = useTranslation(['setting', 'common']);

  const enableBusinessFeatures = useServerConfigStore(serverConfigSelectors.enableBusinessFeatures);
  const transferAgentsFormItems = useTransferAgentsFormItem();
  const resetSettings = useUserStore((s) => s.resetSettings);
  const form = useForm();
  const exportItem = useDataExportItem({ enabled: enableBusinessFeatures });

  const handleReset = useCallback(() => {
    confirmModal({
      cancelText: t('cancel', { ns: 'common' }),
      content: t('danger.reset.confirm'),
      okButtonProps: { danger: true },
      okText: t('danger.reset.action'),
      onOk: () => {
        resetSettings();
        toast.success(t('danger.reset.success'));
      },
      title: t('danger.reset.title'),
    });
  }, [resetSettings, t]);

  const renderExportButtonFormItem = () => {
    return {
      children: exportItem.children,
      desc: exportItem.desc,
      label: (
        <SettingsSearchAnchor id={'storage-export'}>
          {t('storage.actions.export.title')}
        </SettingsSearchAnchor>
      ),
      layout: 'horizontal',
      minWidth: undefined,
    } as const;
  };

  const system: FormGroupItem = {
    children: [
      {
        children: (
          <DataImporter>
            <Button icon={<Icon icon={HardDriveDownload} />}>
              {t('storage.actions.import.button')}
            </Button>
          </DataImporter>
        ),
        label: (
          <SettingsSearchAnchor id={'storage-import'}>
            {t('storage.actions.import.title')}
          </SettingsSearchAnchor>
        ),
        layout: 'horizontal',
        minWidth: undefined,
      },
      ...(enableBusinessFeatures ? [renderExportButtonFormItem()] : []),
      {
        children: (
          <Button variant={'destructive'} onClick={handleReset}>
            {t('danger.reset.action')}
          </Button>
        ),
        desc: t('danger.reset.desc'),
        label: (
          <SettingsSearchAnchor id={'storage-reset'}>
            {t('danger.reset.title')}
          </SettingsSearchAnchor>
        ),
        layout: 'horizontal',
        minWidth: undefined,
      },
    ],
    title: t('storage.actions.title'),
  };

  const dataMigration: FormGroupItem | undefined = transferAgentsFormItems
    ? {
        children: transferAgentsFormItems,
        title: t('storage.migration.title'),
      }
    : undefined;

  return (
    <>
      <Form
        collapsible={false}
        form={form}
        items={[...(dataMigration ? [dataMigration] : []), system]}
        itemsType={'group'}
        variant={'filled'}
        {...FORM_STYLE}
      />
      {enableBusinessFeatures && <AccountDeletion />}
    </>
  );
};

export default AdvancedActions;
