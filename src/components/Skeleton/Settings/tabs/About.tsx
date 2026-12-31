'use client';

import { BRANDING_NAME } from '@lobechat/business-const';
import { isDesktop } from '@lobechat/const';
import { Flexbox } from '@lobehub/ui';
import { Form } from '@lobehub/ui/form';
import { cssVar } from '@lobehub/ui/stylex/cssVar.stylex';
import { useTranslation } from 'react-i18next';

import SkeletonBar from '../../Bar';
import { useSkeletonText } from '../useSkeletonText';
import type { SettingsTabSkeleton } from './types';

/**
 * The "About" group (logo + version row and the desktop update channel).
 */
const Body = () => {
  const { t, ready } = useTranslation('common');
  const setting = useSkeletonText('setting');

  return (
    <Form.Group
      collapsible={false}
      style={{ maxWidth: '1024px', width: '100%' }}
      title={ready ? `${t('about')} ${BRANDING_NAME}` : <SkeletonBar height={18} width={104} />}
      variant={'filled'}
    >
      <Flexbox gap={20} paddingBlock={20} width={'100%'}>
        <Flexbox horizontal align={'center'} gap={16} justify={'space-between'} width={'100%'}>
          <Flexbox horizontal align={'center'} gap={16}>
            <SkeletonBar height={64} radius={16} width={64} />
            <Flexbox align={'flex-start'} gap={6}>
              <div style={{ fontSize: 18, fontWeight: 'bolder' }}>{BRANDING_NAME}</div>
              <SkeletonBar height={22} width={56} />
            </Flexbox>
          </Flexbox>
          {isDesktop && <SkeletonBar height={32} radius={8} width={80} />}
        </Flexbox>
        {isDesktop && (
          <Flexbox horizontal align={'center'} gap={16} justify={'space-between'} width={'100%'}>
            <Flexbox gap={4}>
              <div style={{ fontWeight: 500 }}>
                {setting('tab.advanced.updateChannel.title', 96, 14)}
              </div>
              <div style={{ color: cssVar.colorTextSecondary, fontSize: 12 }}>
                {setting('tab.advanced.updateChannel.desc', 360, 12)}
              </div>
            </Flexbox>
            <SkeletonBar height={32} radius={8} width={200} />
          </Flexbox>
        )}
      </Flexbox>
    </Form.Group>
  );
};

const AboutSkeleton: SettingsTabSkeleton = { Body };

export default AboutSkeleton;
