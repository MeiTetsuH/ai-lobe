import { useTranslation } from 'react-i18next';

import SettingHeader from '@/features/Settings/features/SettingHeader';

import About from './features/About';

interface PageProps {
  mobile?: boolean;
  showSettingHeader?: boolean;
}

const Page = ({ mobile, showSettingHeader = true }: PageProps) => {
  const { t } = useTranslation('setting');
  return (
    <>
      {showSettingHeader && <SettingHeader title={t('tab.about')} />}
      <About mobile={mobile} />
    </>
  );
};

export default Page;
