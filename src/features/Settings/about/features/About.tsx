'use client';

import { BRANDING_NAME } from '@lobechat/business-const';
import { isDesktop } from '@lobechat/const';
import { Flexbox } from '@lobehub/ui';
import { Form } from '@lobehub/ui/form';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import UpdateChannel from './UpdateChannel';
import Version from './Version';

const About = memo<{ mobile?: boolean }>(({ mobile }) => {
  const { t } = useTranslation('common');

  return (
    <Form.Group
      collapsible={false}
      style={{ maxWidth: '1024px', width: '100%' }}
      title={`${t('about')} ${BRANDING_NAME}`}
      variant={'filled'}
    >
      <Flexbox gap={20} paddingBlock={20} width={'100%'}>
        <Version mobile={mobile} />
        {isDesktop && <UpdateChannel mobile={mobile} />}
      </Flexbox>
    </Form.Group>
  );
});

export default About;
