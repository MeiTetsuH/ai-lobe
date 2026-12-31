'use client';

import { type DropdownItem } from '@lobehub/ui';
import { ActionIcon, DropdownMenu, Flexbox, Icon } from '@lobehub/ui';
import { CircleHelp, FlaskConical, Send, Settings2, SettingsIcon } from 'lucide-react';
import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useHelpMenuBugReportItem } from '@/business/client/hooks/useHelpMenuBugReportItem';
import ThemeButton from '@/features/User/UserPanel/ThemeButton';
import WorkspaceLink from '@/features/Workspace/WorkspaceLink';
import { useNavLayout } from '@/hooks/useNavLayout';
import { useAnalytics } from '@/libs/analytics/client';
import { serverConfigSelectors, useServerConfigStore } from '@/store/serverConfig';
import { useUserStore } from '@/store/user';
import { labPreferSelectors } from '@/store/user/slices/preference/selectors/labPrefer';

type FooterMenuItems = NonNullable<DropdownItem[]>;

const FOOTER_ICON_SIZE = { blockSize: 24, size: 14 };

/**
 * Wrap each clickable menu item with a unified click tracker, preserving any
 * existing onClick. Skips dividers and items without a key. Used to measure
 * which footer menu entries get clicked (breakdown by `key`).
 */
const injectMenuTracking = (
  items: FooterMenuItems,
  track: (key: string) => void,
): FooterMenuItems =>
  items.map((item) => {
    if (!item || (item as { type?: string }).type === 'divider') return item;
    const key = (item as { key?: string | number }).key;
    if (!key) return item;
    const originalOnClick = (item as { onClick?: (info: unknown) => void }).onClick;
    return {
      ...item,
      onClick: (info: unknown) => {
        track(String(key));
        originalOnClick?.(info);
      },
    };
  });

/**
 * Collect the keys of click-trackable items — the exact same set wrapped by
 * `injectMenuTracking` (non-divider items with a key). Used so the menu-open
 * exposure event reports only keys that can later emit `home_footer_menu_clicked`,
 * keeping per-key CTR denominators and numerators aligned.
 */
const collectMenuKeys = (items: FooterMenuItems): string[] =>
  items
    .filter((item) => item && (item as { type?: string }).type !== 'divider')
    .map((item) => (item as { key?: string | number }).key)
    .filter((key): key is string | number => Boolean(key))
    .map(String);

const Footer = memo(() => {
  const { t } = useTranslation('common');
  const { analytics } = useAnalytics();
  const { footer } = useNavLayout();
  const enableBusinessFeatures = useServerConfigStore(serverConfigSelectors.enableBusinessFeatures);
  const enableBugReport = useUserStore(labPreferSelectors.enableTopicBugReport);
  const bugReportItem = useHelpMenuBugReportItem();

  const trackMenuClick = useCallback(
    (key: string) => {
      try {
        analytics?.track({
          name: 'home_footer_menu_clicked',
          properties: { key, spm: `homepage.footer.${key}.clicked` },
        });
      } catch {
        // silently ignore tracking errors to avoid affecting business logic
      }
    },
    [analytics],
  );

  const { helpMenuItems, trackedMenuKeys } = useMemo<{
    helpMenuItems: DropdownItem[];
    trackedMenuKeys: string[];
  }>(() => {
    // The compact footer gives Settings its own icon beside Help; only the
    // expanded footer, which has no such icon, lists it in the menu.
    const settingsGroup: FooterMenuItems =
      footer.showSettingsEntry && footer.layout === 'expanded'
        ? [
            {
              icon: <Icon icon={Settings2} />,
              key: 'setting',
              // Opens the active space's own settings; the settings sidebar
              // card switches to account settings.
              label: <WorkspaceLink to="/settings">{t('userPanel.setting')}</WorkspaceLink>,
            },
          ]
        : [];
    const inviteGroup: FooterMenuItems = enableBusinessFeatures
      ? [
          {
            icon: <Icon icon={Send} />,
            key: 'inviteFriend',
            label: (
              <WorkspaceLink to="/settings/referral">{t('userPanel.inviteFriend')}</WorkspaceLink>
            ),
          },
        ]
      : [];
    const helpGroup: FooterMenuItems = enableBugReport && bugReportItem ? [bugReportItem] : [];
    const productGroup: FooterMenuItems =
      footer.showEvalEntry && footer.layout === 'compact'
        ? [
            {
              icon: <Icon icon={FlaskConical} />,
              key: 'eval',
              label: <WorkspaceLink to="/eval">Evaluation Lab</WorkspaceLink>,
            },
          ]
        : [];
    // A divider only between groups that have items, never at an edge or doubled.
    const ownItems: FooterMenuItems = [settingsGroup, inviteGroup, helpGroup, productGroup]
      .filter((group) => group.length > 0)
      .flatMap((group, index) => (index === 0 ? group : [{ type: 'divider' as const }, ...group]));

    return {
      helpMenuItems: injectMenuTracking(ownItems, trackMenuClick),
      trackedMenuKeys: collectMenuKeys(ownItems),
    };
  }, [
    trackMenuClick,
    footer.showSettingsEntry,
    footer.layout,
    footer.showEvalEntry,
    enableBusinessFeatures,
    enableBugReport,
    bugReportItem,
    t,
  ]);

  const handleMenuOpenChange = useCallback(
    (open: boolean) => {
      if (!open) return;
      try {
        analytics?.track({
          name: 'home_footer_menu_opened',
          properties: { keys: trackedMenuKeys.join(','), spm: 'homepage.footer.opened' },
        });
      } catch {
        // silently ignore tracking errors to avoid affecting business logic
      }
    },
    [analytics, trackedMenuKeys],
  );

  const hasHelpMenu = helpMenuItems.length > 0;

  return footer.layout === 'expanded' ? (
    <Flexbox horizontal align={'center'} gap={2} justify={'space-between'} padding={8}>
      <Flexbox horizontal align={'center'} flex={1} gap={2}>
        {hasHelpMenu && (
          <DropdownMenu
            items={helpMenuItems}
            placement="topLeft"
            onOpenChange={handleMenuOpenChange}
          >
            <ActionIcon
              aria-label={t('userPanel.help')}
              icon={CircleHelp}
              size={FOOTER_ICON_SIZE}
            />
          </DropdownMenu>
        )}
        <WorkspaceLink to="/eval">
          <ActionIcon icon={FlaskConical} size={FOOTER_ICON_SIZE} title="Evaluation Lab" />
        </WorkspaceLink>
      </Flexbox>
      <ThemeButton placement={'topCenter'} size={16} />
    </Flexbox>
  ) : (
    <Flexbox horizontal align={'center'} gap={2} padding={8}>
      {hasHelpMenu && (
        <DropdownMenu items={helpMenuItems} placement="topLeft" onOpenChange={handleMenuOpenChange}>
          <ActionIcon aria-label={t('userPanel.help')} icon={CircleHelp} size={FOOTER_ICON_SIZE} />
        </DropdownMenu>
      )}
      {footer.showSettingsEntry && (
        <WorkspaceLink to="/settings">
          <ActionIcon
            aria-label={t('userPanel.setting')}
            icon={SettingsIcon}
            size={FOOTER_ICON_SIZE}
            title={t('userPanel.setting')}
          />
        </WorkspaceLink>
      )}
    </Flexbox>
  );
});

export default Footer;
