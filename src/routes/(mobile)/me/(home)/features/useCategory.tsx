import { CircleUserRound, Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import useBusinessMeCells from '@/business/client/features/User/useBusinessMeCells';
import { type CellProps } from '@/components/Cell';
import { useUserStore } from '@/store/user';
import { authSelectors } from '@/store/user/selectors';

const isDivider = (item: CellProps | undefined): boolean => item?.type === 'divider';

export const useCategory = () => {
  const navigate = useNavigate();
  const { t } = useTranslation('common');
  const [isLoginWithAuth] = useUserStore((s) => [authSelectors.isLoginWithAuth(s)]);
  const businessMeCells = useBusinessMeCells();

  const profile: CellProps[] = [
    {
      icon: CircleUserRound,
      key: 'profile',
      label: t('userPanel.profile'),
      onClick: () => navigate('/me/profile'),
    },
  ];

  const settings: CellProps[] = [
    {
      icon: Settings2,
      key: 'setting',
      label: t('userPanel.setting'),
      onClick: () => navigate('/me/settings'),
    },
  ];

  const contentItems: CellProps[] = isLoginWithAuth
    ? [
        ...profile,
        ...settings,
        ...(businessMeCells.length > 0 ? [{ type: 'divider' as const }, ...businessMeCells] : []),
      ].filter(Boolean)
    : [];

  const mainItems: CellProps[] = (
    contentItems.length > 0 ? [{ type: 'divider' as const }, ...contentItems] : []
  ).filter((item, index, arr) => index === 0 || !(isDivider(item) && isDivider(arr[index - 1])));

  while (mainItems.length > 0 && isDivider(mainItems.at(-1))) {
    mainItems.pop();
  }

  return mainItems;
};
