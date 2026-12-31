'use client';

import { Alert, Button, Flexbox, Icon } from '@lobehub/ui';
import { LaptopMinimalIcon, TerminalIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { mountImperative } from '@/components/ImperativeMount';
import { DeviceConnectModal } from '@/features/DeviceManager';

const openCliConnect = () =>
  mountImperative(({ close, open }) => (
    <DeviceConnectModal initialTab={'cli'} open={open} scope={'personal'} onClose={close} />
  ));

/**
 * Web-only: shown instead of the install button for a server that runs only on
 * the user's computer (pure stdio, or an HTTP endpoint on localhost), which
 * the web app cannot install. Guides connecting a computer via the CLI.
 */
const LocalOnlyGuide = () => {
  const { t } = useTranslation('discover');

  return (
    <Alert
      showIcon={false}
      description={
        <Flexbox gap={12}>
          {t('mcp.details.localOnly.desc')}
          <Button block icon={<Icon icon={TerminalIcon} />} onClick={openCliConnect}>
            {t('mcp.details.localOnly.connectCli')}
          </Button>
        </Flexbox>
      }
      title={
        <Flexbox horizontal align={'center'} gap={6}>
          <Icon icon={LaptopMinimalIcon} />
          {t('mcp.details.localOnly.title')}
        </Flexbox>
      }
    />
  );
};

export default LocalOnlyGuide;
